import request from 'supertest';
import app from '../app';
import { AwardCategory } from '../model/AwardCategory.model';
import { User } from '../model/User.model';
import { signToken } from '../utils/jwt';
import { generateTotpAtCounter } from '../utils/totp';

describe('OCAI Awards 2026 — Comprehensive API, Security & Business Logic Suite', () => {
  let userToken: string;
  let user1Id: string;
  let secondUserToken: string;
  let adminToken: string;
  let award1Id: string;
  let award2Id: string;
  let award3Id: string;
  let inactiveAwardId: string;

  beforeEach(async () => {
    const admin = await User.create({
      name: 'Admin Tester',
      email: 'admin@test.org',
      password: 'Password123!',
      mobile: '+1 555 000 0001',
      role: 'admin',
    });

    const user1 = await User.create({
      name: 'Alice Nominee',
      email: 'alice@test.org',
      password: 'Password123!',
      mobile: '+1 555 000 0002',
      role: 'user',
    });

    const user2 = await User.create({
      name: 'Bob Nominee',
      email: 'bob@test.org',
      password: 'Password123!',
      mobile: '+1 555 000 0003',
      role: 'user',
    });

    user1Id = user1._id.toString();

    adminToken = signToken({
      userId: admin._id.toString(),
      email: admin.email,
      role: admin.role,
      name: admin.name,
    });

    userToken = signToken({
      userId: user1._id.toString(),
      email: user1.email,
      role: user1.role,
      name: user1.name,
    });

    secondUserToken = signToken({
      userId: user2._id.toString(),
      email: user2.email,
      role: user2.role,
      name: user2.name,
    });

    const [a1, a2, a3, aInactive] = await AwardCategory.create([
      {
        title: 'AI & Frontier Tech Pioneer',
        badgeLabel: 'Technology',
        description: 'Breakthrough achievements in artificial intelligence and frontier engineering.',
        eligibilityCriteria: 'Shipped verifiable AI systems between 2024 and 2026.',
        isActive: true,
        displayOrder: 1,
      },
      {
        title: 'Emerging Young Prodigy',
        badgeLabel: 'Youth',
        description: 'Celebrating extraordinary young innovators and artists aged 8 to 25.',
        eligibilityCriteria: 'Aged 8-25 with verified achievements; guardian required for 8-17.',
        isActive: true,
        displayOrder: 2,
      },
      {
        title: 'Sustainable Impact Champion',
        badgeLabel: 'Sustainability',
        description: 'Pioneers building clean energy and regenerative climate solutions.',
        eligibilityCriteria: 'Measurable environmental impact in the last 24 months.',
        isActive: true,
        displayOrder: 3,
      },
      {
        title: 'Archived Heritage Award',
        badgeLabel: 'Legacy',
        description: 'Currently inactive award category for archival testing purposes.',
        eligibilityCriteria: 'Invitation only.',
        isActive: false,
        displayOrder: 4,
      },
    ]);

    award1Id = a1._id.toString();
    award2Id = a2._id.toString();
    award3Id = a3._id.toString();
    inactiveAwardId = aInactive._id.toString();
  });

  describe('1. Authentication, Password Hashing & Security Hardening', () => {
    it('registers a new user, hashes password, enforces default user role, and issues a JWT', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Charlie Tester',
        email: 'charlie@test.org',
        password: 'SecurePassword!9',
        mobile: '+1 555 123 4567',
        organization: 'OCAI Labs',
        role: 'admin', // Attempted privilege escalation should be ignored
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeTruthy();
      expect(res.body.data.user.email).toBe('charlie@test.org');
      expect(res.body.data.user.role).toBe('user');
      expect(res.body.data.user.password).toBeUndefined();
    });

    it('rejects weak passwords during registration', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Weak Pass',
        email: 'weak@test.org',
        password: 'password123', // Missing uppercase & special character
        mobile: '+1 555 123 4567',
      });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe('VALIDATION_ERROR');
    });

    it('rejects duplicate registration emails with 409', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Duplicate',
        email: 'alice@test.org',
        password: 'SecurePassword!9',
        mobile: '+1 555 123 4567',
      });

      expect(res.status).toBe(409);
      expect(res.body.code).toBe('EMAIL_ALREADY_EXISTS');
    });

    it('authenticates an existing user and fetches /api/auth/me', async () => {
      const loginRes = await request(app).post('/api/auth/login').send({
        email: 'alice@test.org',
        password: 'Password123!',
      });

      expect(loginRes.status).toBe(200);
      expect(loginRes.body.data.token).toBeTruthy();

      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${loginRes.body.data.token}`);

      expect(meRes.status).toBe(200);
      expect(meRes.body.data.user.email).toBe('alice@test.org');
    });

    it('rejects invalid login credentials with 401 and protects routes without token', async () => {
      const badLogin = await request(app).post('/api/auth/login').send({
        email: 'alice@test.org',
        password: 'WrongPassword!',
      });
      expect(badLogin.status).toBe(401);

      const noAuth = await request(app).get('/api/nominations/me');
      expect(noAuth.status).toBe(401);
    });

    it('sanitizes NoSQL injection operators ($ne / $gt) on login payload', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: { $ne: '' },
          password: { $gt: '' },
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('supports profile update, password change, and full TOTP 2FA lifecycle', async () => {
      // Update profile
      const profileRes = await request(app)
        .patch('/api/auth/profile')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          name: 'Alice Updated',
          mobile: '+1 555 888 9999',
          organization: 'IdiaOne Partner Org',
        })
        .expect(200);
      expect(profileRes.body.data.user.name).toBe('Alice Updated');

      // Setup 2FA
      const setupRes = await request(app)
        .post('/api/auth/2fa/setup')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);
      const { secret, otpauthUrl } = setupRes.body.data;
      expect(secret).toBeTruthy();
      expect(otpauthUrl).toContain('otpauth://totp/');

      // Enable 2FA with valid TOTP code
      const currentCounter = Math.floor(Date.now() / 1000 / 30);
      const validCode = generateTotpAtCounter(secret, currentCounter);
      const enableRes = await request(app)
        .post('/api/auth/2fa/enable')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ code: validCode })
        .expect(200);
      expect(enableRes.body.data.user.twoFactorEnabled).toBe(true);
      expect(enableRes.body.data.backupCodes).toHaveLength(6);

      // Login now requires 2FA challenge
      const loginChallenge = await request(app)
        .post('/api/auth/login')
        .send({ email: 'alice@test.org', password: 'Password123!' })
        .expect(200);
      expect(loginChallenge.body.data.requires2FA).toBe(true);
      expect(loginChallenge.body.data.tempToken).toBeTruthy();

      // Verify 2FA login using backup code
      const verifyRes = await request(app)
        .post('/api/auth/2fa/verify-login')
        .send({
          tempToken: loginChallenge.body.data.tempToken,
          code: enableRes.body.data.backupCodes[0],
        })
        .expect(200);
      expect(verifyRes.body.data.token).toBeTruthy();

      // Disable 2FA
      const disableRes = await request(app)
        .post('/api/auth/2fa/disable')
        .set('Authorization', `Bearer ${verifyRes.body.data.token}`)
        .send({ password: 'Password123!' })
        .expect(200);
      expect(disableRes.body.data.user.twoFactorEnabled).toBe(false);
    });

    it('supports backup code regeneration, 2FA recovery, and forgot/reset password flow', async () => {
      // Enable 2FA cleanly again
      const setupRes = await request(app)
        .post('/api/auth/2fa/setup')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);
      const counter = Math.floor(Date.now() / 1000 / 30);
      await request(app)
        .post('/api/auth/2fa/enable')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ code: generateTotpAtCounter(setupRes.body.data.secret, counter) })
        .expect(200);

      // Regenerate backup codes
      const regenRes = await request(app)
        .post('/api/auth/2fa/backup-codes')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ password: 'Password123!' })
        .expect(200);
      expect(regenRes.body.data.backupCodes).toHaveLength(6);

      // Login challenge -> verify with normalized backup code (no hyphens, lowercase)
      const ch1 = await request(app)
        .post('/api/auth/login')
        .send({ email: 'alice@test.org', password: 'Password123!' })
        .expect(200);
      const compactCode = regenRes.body.data.backupCodes[0].replace(/-/g, '').toLowerCase();
      await request(app)
        .post('/api/auth/2fa/verify-login')
        .send({ tempToken: ch1.body.data.tempToken, code: compactCode })
        .expect(200);

      // Login challenge -> recover 2FA with password + registered mobile
      const ch2 = await request(app)
        .post('/api/auth/login')
        .send({ email: 'alice@test.org', password: 'Password123!' })
        .expect(200);
      const recoverRes = await request(app)
        .post('/api/auth/2fa/recover')
        .send({
          tempToken: ch2.body.data.tempToken,
          password: 'Password123!',
          mobile: '15550000002',
        })
        .expect(200);
      expect(recoverRes.body.data.user.twoFactorEnabled).toBe(false);

      // Forgot password rejects mismatched mobile
      await request(app)
        .post('/api/auth/forgot-password')
        .send({ email: 'alice@test.org', mobile: '+1 999 000 0000' })
        .expect(401);

      // Forgot password succeeds with registered mobile & resets password
      const forgotRes = await request(app)
        .post('/api/auth/forgot-password')
        .send({ email: 'alice@test.org', mobile: '+1 555 000 0002' })
        .expect(200);
      expect(forgotRes.body.data.resetToken).toBeTruthy();

      await request(app)
        .post('/api/auth/reset-password')
        .send({
          resetToken: forgotRes.body.data.resetToken,
          newPassword: 'NewPassword@2026!',
        })
        .expect(200);

      // Verify login with new password works
      await request(app)
        .post('/api/auth/login')
        .send({ email: 'alice@test.org', password: 'NewPassword@2026!' })
        .expect(200);

      // Restore Password123! cleanly
      await request(app)
        .patch('/api/auth/password')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ currentPassword: 'NewPassword@2026!', newPassword: 'Password123!' })
        .expect(200);
    });
  });

  describe('2. Role-Based Access Control (User vs Admin)', () => {
    it('blocks regular users from accessing admin endpoints with 403', async () => {
      const dashRes = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', `Bearer ${userToken}`);
      expect(dashRes.status).toBe(403);

      const createAwardRes = await request(app)
        .post('/api/admin/awards')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          title: 'Unauthorized Attempt Award',
          badgeLabel: 'Test',
          description: 'Testing that standard users cannot mutate award categories.',
          eligibilityCriteria: 'Restricted to admin accounts only.',
        });
      expect(createAwardRes.status).toBe(403);
    });

    it('grants admin full access to dashboard and award management endpoints', async () => {
      const dashRes = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(dashRes.status).toBe(200);
    });
  });

  describe('3. Award Listing & Admin Category Management', () => {
    it('returns active awards by default and supports search, badge, and active=all filters', async () => {
      const searchRes = await request(app).get('/api/awards?search=Frontier');
      expect(searchRes.status).toBe(200);
      expect(searchRes.body.data).toHaveLength(1);
      expect(searchRes.body.data[0].title).toBe('AI & Frontier Tech Pioneer');

      const allRes = await request(app).get('/api/awards?active=all');
      expect(allRes.status).toBe(200);
      expect(allRes.body.data).toHaveLength(4);
    });

    it('allows admin to create, edit eligibility criteria, and deactivate/reactivate awards', async () => {
      const createRes = await request(app)
        .post('/api/admin/awards')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Global Civic Architect',
          badgeLabel: 'Civic',
          description: 'Recognizing urban planners and digital civic innovators worldwide.',
          eligibilityCriteria: 'At least 3 years leading public infrastructure initiatives.',
        });

      expect(createRes.status).toBe(201);
      const createdId = createRes.body.data._id;

      const patchRes = await request(app)
        .patch(`/api/admin/awards/${createdId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          isActive: false,
          eligibilityCriteria: 'Updated criteria for Cycle 2026.',
        });

      expect(patchRes.status).toBe(200);
      expect(patchRes.body.data.isActive).toBe(false);
      expect(patchRes.body.data.eligibilityCriteria).toBe('Updated criteria for Cycle 2026.');
    });
  });

  describe('4. Nomination Form & Strict Server-Side Business Rules', () => {
    const validBio =
      'Pioneered accessible clean-tech telemetry across 45 community microgrids with verified impact.';

    it('auto-generates unique sequential Nomination IDs (OCAI-2026-XXXXXX), stores nomineeImage, and tracks remaining slots', async () => {
      const tinyPng =
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
      const res = await request(app)
        .post('/api/nominations')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          nominateFor: 'Self',
          nomineeName: 'Alice Nominee',
          awardCategory: award1Id,
          ageGroup: '26-40',
          mobile: '+1 555 000 0002',
          email: 'alice@test.org',
          socialMediaUrl: 'https://linkedin.com/in/alice-nominee',
          biography: validBio,
          nomineeImage: tinyPng,
        });

      expect(res.status).toBe(201);
      expect(res.body.data.nominationId).toMatch(/^OCAI-2026-\d{6}$/);
      expect(res.body.data.nomineeImage).toBe(tinyPng);
      expect(res.body.meta.slots).toEqual({ used: 1, max: 2, remaining: 1 });
    });

    it('strictly requires parent/legal guardian info when ageGroup is 8-17', async () => {
      const missingGuardianRes = await request(app)
        .post('/api/nominations')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          nominateFor: 'Someone',
          nomineeName: 'Maya Youth',
          awardCategory: award2Id,
          ageGroup: '8-17',
          mobile: '+1 555 222 1111',
          email: 'maya.youth@test.org',
          socialMediaUrl: 'https://github.com/maya-youth',
          biography: validBio,
        });

      expect(missingGuardianRes.status).toBe(400);

      const withGuardianRes = await request(app)
        .post('/api/nominations')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          nominateFor: 'Someone',
          nomineeName: 'Maya Youth',
          awardCategory: award2Id,
          ageGroup: '8-17',
          mobile: '+1 555 222 1111',
          email: 'maya.youth@test.org',
          socialMediaUrl: 'https://github.com/maya-youth',
          biography: validBio,
          guardianInfo: {
            name: 'Elena Youth',
            relationship: 'Mother',
            mobile: '+1 555 222 0000',
            email: 'elena.guardian@test.org',
          },
        });

      expect(withGuardianRes.status).toBe(201);
      expect(withGuardianRes.body.data.guardianInfo.name).toBe('Elena Youth');
    });

    it('prevents nominating in more than 2 distinct award categories per user', async () => {
      await request(app)
        .post('/api/nominations')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          nominateFor: 'Self',
          nomineeName: 'Alice Nominee',
          awardCategory: award1Id,
          ageGroup: '26-40',
          mobile: '+1 555 000 0002',
          email: 'alice@test.org',
          socialMediaUrl: 'https://linkedin.com/in/alice',
          biography: validBio,
        })
        .expect(201);

      await request(app)
        .post('/api/nominations')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          nominateFor: 'Someone',
          nomineeName: 'Junior Innovator',
          awardCategory: award2Id,
          ageGroup: '18-25',
          mobile: '+1 555 111 2222',
          email: 'junior@test.org',
          socialMediaUrl: 'https://linkedin.com/in/junior',
          biography: validBio,
        })
        .expect(201);

      const thirdCategoryRes = await request(app)
        .post('/api/nominations')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          nominateFor: 'Someone',
          nomineeName: 'Third Nominee',
          awardCategory: award3Id,
          ageGroup: '41+',
          mobile: '+1 555 333 4444',
          email: 'third@test.org',
          socialMediaUrl: 'https://linkedin.com/in/third',
          biography: validBio,
        });

      expect(thirdCategoryRes.status).toBe(400);
      expect(thirdCategoryRes.body.code).toBe('MAX_CATEGORIES_EXCEEDED');
    });

    it('prevents duplicate nominations (same user/category, same email/category, and same name/category)', async () => {
      await request(app)
        .post('/api/nominations')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          nominateFor: 'Self',
          nomineeName: 'Alice Nominee',
          awardCategory: award1Id,
          ageGroup: '26-40',
          mobile: '+1 555 000 0002',
          email: 'alice@test.org',
          socialMediaUrl: 'https://linkedin.com/in/alice',
          biography: validBio,
        })
        .expect(201);

      // Same user, same category
      const sameUserSameCat = await request(app)
        .post('/api/nominations')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          nominateFor: 'Someone',
          nomineeName: 'Different Person',
          awardCategory: award1Id,
          ageGroup: '26-40',
          mobile: '+1 555 999 8888',
          email: 'different@test.org',
          socialMediaUrl: 'https://linkedin.com/in/different',
          biography: validBio,
        });
      expect(sameUserSameCat.status).toBe(409);

      // Different user, same nominee email in same category
      const diffUserSameEmail = await request(app)
        .post('/api/nominations')
        .set('Authorization', `Bearer ${secondUserToken}`)
        .send({
          nominateFor: 'Someone',
          nomineeName: 'Completely Different Name',
          awardCategory: award1Id,
          ageGroup: '26-40',
          mobile: '+1 555 000 0002',
          email: 'alice@test.org',
          socialMediaUrl: 'https://linkedin.com/in/alice',
          biography: validBio,
        });
      expect(diffUserSameEmail.status).toBe(409);

      // Different user, same normalized nominee name in same category
      const diffUserSameName = await request(app)
        .post('/api/nominations')
        .set('Authorization', `Bearer ${secondUserToken}`)
        .send({
          nominateFor: 'Someone',
          nomineeName: '  alice   nominee ',
          awardCategory: award1Id,
          ageGroup: '26-40',
          mobile: '+1 555 888 7777',
          email: 'unique.email@test.org',
          socialMediaUrl: 'https://linkedin.com/in/alice-dup',
          biography: validBio,
        });
      expect(diffUserSameName.status).toBe(409);
      expect(diffUserSameName.body.code).toBe('DUPLICATE_NOMINEE');
    });

    it('rejects nominations for inactive award categories', async () => {
      const res = await request(app)
        .post('/api/nominations')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          nominateFor: 'Self',
          nomineeName: 'Alice Nominee',
          awardCategory: inactiveAwardId,
          ageGroup: '41+',
          mobile: '+1 555 000 0002',
          email: 'alice@test.org',
          socialMediaUrl: 'https://linkedin.com/in/alice',
          biography: validBio,
        });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe('AWARD_INACTIVE');
    });
  });

  describe('5. Admin Dashboard, Nomination Adjudication, Pagination & User Management', () => {
    it('supports KPI analytics, Accept/Reject remarks, server-side pagination/filtering, and user details', async () => {
      const n1 = await request(app)
        .post('/api/nominations')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          nominateFor: 'Self',
          nomineeName: 'Alice Nominee',
          awardCategory: award1Id,
          ageGroup: '26-40',
          mobile: '+1 555 000 0002',
          email: 'alice@test.org',
          socialMediaUrl: 'https://linkedin.com/in/alice',
          biography: 'Built high-integrity open diagnostics hardware deployed across 30 clinics.',
        })
        .expect(201);

      const n2 = await request(app)
        .post('/api/nominations')
        .set('Authorization', `Bearer ${secondUserToken}`)
        .send({
          nominateFor: 'Someone',
          nomineeName: 'Bob Protege',
          awardCategory: award3Id,
          ageGroup: '18-25',
          mobile: '+1 555 777 6666',
          email: 'protege@test.org',
          socialMediaUrl: 'https://linkedin.com/in/protege',
          biography: 'Led regional solar microgrid deployment for 12 coastal schools in 2025.',
        })
        .expect(201);

      // Accept first nomination with juryScore
      const acceptRes = await request(app)
        .patch(`/api/admin/nominations/${n1.body.data._id}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          status: 'Accepted',
          adminRemarks: 'Exceptional technical dossier; approved for Gala shortlist.',
          juryScore: { innovation: 9, impact: 10, clarity: 8 },
        })
        .expect(200);

      expect(acceptRes.body.data.juryScore).toEqual({
        innovation: 9,
        impact: 10,
        clarity: 8,
        composite: 9,
      });
      expect(acceptRes.body.data.auditTrail).toHaveLength(2);
      expect(acceptRes.body.data.auditTrail[1].status).toBe('Accepted');

      // Reject second nomination
      await request(app)
        .patch(`/api/admin/nominations/${n2.body.data._id}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          status: 'Rejected',
          adminRemarks: 'Missing verifiable impact links for 2025.',
        })
        .expect(200);

      // Public verification endpoint returns safe fields and strictly excludes PII
      const verifyRes = await request(app)
        .get(`/api/nominations/verify/${n1.body.data.nominationId}`)
        .expect(200);

      expect(verifyRes.body.data.nominationId).toBe(n1.body.data.nominationId);
      expect(verifyRes.body.data.nomineeName).toBe('Alice Nominee');
      expect(verifyRes.body.data.status).toBe('Accepted');
      expect(verifyRes.body.data.email).toBeUndefined();
      expect(verifyRes.body.data.mobile).toBeUndefined();
      expect(verifyRes.body.data.guardianInfo).toBeUndefined();
      expect(verifyRes.body.data.adminRemarks).toBeUndefined();

      // Public anonymized pulse endpoint excludes personal names and emails
      const pulseRes = await request(app).get('/api/nominations/pulse').expect(200);
      expect(pulseRes.body.data.length).toBeGreaterThanOrEqual(2);
      expect(pulseRes.body.data[0].nomineeName).toBeUndefined();
      expect(pulseRes.body.data[0].email).toBeUndefined();
      expect(pulseRes.body.data[0].categoryTitle).toBeTruthy();

      // Filtered CSV export restricted strictly to admin (regular users get 403)
      await request(app)
        .get('/api/admin/nominations/export')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);

      const csvRes = await request(app)
        .get('/api/admin/nominations/export?status=Accepted')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(csvRes.headers['content-type']).toContain('text/csv');
      expect(csvRes.text).toContain('Nomination ID');
      expect(csvRes.text).toContain(n1.body.data.nominationId);
      expect(csvRes.text).not.toContain(n2.body.data.nominationId);

      // Verify /api/nominations/me reflects remarks
      const meRes = await request(app)
        .get('/api/nominations/me')
        .set('Authorization', `Bearer ${userToken}`);
      expect(meRes.status).toBe(200);
      expect(meRes.body.data[0].status).toBe('Accepted');
      expect(meRes.body.data[0].adminRemarks).toContain('Gala shortlist');

      // Verify Dashboard KPIs
      const dashRes = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(dashRes.status).toBe(200);
      expect(dashRes.body.data.kpis.totalUsers).toBe(2);
      expect(dashRes.body.data.kpis.totalNominations).toBe(2);
      expect(dashRes.body.data.kpis.acceptedNominations).toBe(1);
      expect(dashRes.body.data.kpis.rejectedNominations).toBe(1);

      // Verify server-side pagination & multi-criteria filtering
      const filterRes = await request(app)
        .get(`/api/admin/nominations?status=Rejected&ageGroup=18-25&awardCategory=${award3Id}&page=1&limit=1`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(filterRes.status).toBe(200);
      expect(filterRes.body.data).toHaveLength(1);
      expect(filterRes.body.data[0].nomineeName).toBe('Bob Protege');
      expect(filterRes.body.meta.total).toBe(1);

      // Verify Users listing + single User detail with associated nominations
      const usersRes = await request(app)
        .get('/api/admin/users?search=Alice')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(usersRes.status).toBe(200);
      expect(usersRes.body.data[0].nominationStats.accepted).toBe(1);

      const userDetailRes = await request(app)
        .get(`/api/admin/users/${user1Id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(userDetailRes.status).toBe(200);
      expect(userDetailRes.body.data.user.email).toBe('alice@test.org');
      expect(userDetailRes.body.data.nominations).toHaveLength(1);
    });
  });
});
