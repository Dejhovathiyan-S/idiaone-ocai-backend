import { connectDatabase, disconnectDatabase } from '../../config/database';
import { env } from '../../config/env';
import { AwardCategory } from '../../model/AwardCategory.model';
import { Counter } from '../../model/Counter.model';
import { Nomination } from '../../model/Nomination.model';
import { User } from '../../model/User.model';

export async function runSeed(): Promise<void> {
  console.log('[Seed] Clearing existing OCAI Awards 2026 collections...');
  await Promise.all([
    Nomination.deleteMany({}),
    AwardCategory.deleteMany({}),
    User.deleteMany({}),
    Counter.deleteMany({}),
  ]);

  console.log('[Seed] Creating Admin and Sample User accounts...');
  const admin = await User.create({
    name: 'Victoria Sterling',
    email: 'admin@ocaiawards2026.org',
    password: 'Admin@2026!',
    mobile: '+1 415 555 0101',
    organization: 'OCAI Global Secretariat',
    role: 'admin',
  });

  const sampleUsers = await User.create([
    {
      name: 'Aarav Mehta',
      email: 'aarav.mehta@example.org',
      password: 'User@2026!',
      mobile: '+91 98201 55102',
      organization: 'Veda Robotics Lab',
      role: 'user',
    },
    {
      name: 'Elena Rostova',
      email: 'elena.rostova@example.org',
      password: 'User@2026!',
      mobile: '+41 44 580 2219',
      organization: 'Helios Climate Initiative',
      role: 'user',
    },
    {
      name: 'Marcus Chen',
      email: 'marcus.chen@example.org',
      password: 'User@2026!',
      mobile: '+65 9123 4480',
      organization: 'Luminary Interactive',
      role: 'user',
    },
    {
      name: 'Priya Nair',
      email: 'priya.nair@example.org',
      password: 'User@2026!',
      mobile: '+91 98450 77310',
      organization: 'Horizon Youth Foundation',
      role: 'user',
    },
    {
      name: 'Lucas Moreau',
      email: 'lucas.moreau@example.org',
      password: 'User@2026!',
      mobile: '+33 6 12 45 89 00',
      organization: 'Atelier Lumiere',
      role: 'user',
    },
    {
      name: 'Zara Al-Mansoor',
      email: 'zara.almansoor@example.org',
      password: 'User@2026!',
      mobile: '+971 50 442 8811',
      organization: 'Crescent Ventures',
      role: 'user',
    },
  ]);

  console.log('[Seed] Creating OCAI 2026 Award Categories...');
  const categories = await AwardCategory.create([
    {
      title: 'Global Visionary of the Year',
      badgeLabel: 'Leadership',
      description:
        'Honors executive leaders and institution builders whose strategic foresight has reshaped entire industries or communities across borders.',
      eligibilityCriteria:
        'Open to founders, executives, and civic leaders with at least 5 years of measurable cross-border impact.',
      accentColor: '#D4AF37',
      displayOrder: 1,
      isActive: true,
      createdBy: admin._id,
    },
    {
      title: 'Emerging Young Prodigy',
      badgeLabel: 'Youth Excellence',
      description:
        'Celebrates extraordinary young innovators, scientists, artists, and changemakers aged 8 to 25 pushing boundaries early in their journey.',
      eligibilityCriteria:
        'Nominees aged 8-25 demonstrating verified achievements in STEM, arts, or civic impact. Guardian consent required for ages 8-17.',
      accentColor: '#F59E0B',
      displayOrder: 2,
      isActive: true,
      createdBy: admin._id,
    },
    {
      title: 'AI & Frontier Tech Pioneer',
      badgeLabel: 'Technology',
      description:
        'Recognizes breakthrough engineering in artificial intelligence, spatial computing, quantum systems, and ethical automation.',
      eligibilityCriteria:
        'Individuals or lead architects who shipped a verifiable frontier technology product or open research milestone in 2024-2026.',
      accentColor: '#38BDF8',
      displayOrder: 3,
      isActive: true,
      createdBy: admin._id,
    },
    {
      title: 'Creative Arts & Digital Cinema',
      badgeLabel: 'Arts & Media',
      description:
        'Spotlights directors, visual storytellers, sound designers, and immersive media creators elevating global culture.',
      eligibilityCriteria:
        'Creators with publicly exhibited digital films, interactive installations, or original cultural productions.',
      accentColor: '#E879F9',
      displayOrder: 4,
      isActive: true,
      createdBy: admin._id,
    },
    {
      title: 'Sustainable Impact Champion',
      badgeLabel: 'Sustainability',
      description:
        'Dedicated to pioneers advancing clean energy, circular economies, regenerative ecosystems, and climate resilience.',
      eligibilityCriteria:
        'Measurable environmental or social sustainability outcomes audited or publicly documented within the past 24 months.',
      accentColor: '#10B981',
      displayOrder: 5,
      isActive: true,
      createdBy: admin._id,
    },
    {
      title: 'Entrepreneurial Trailblazer',
      badgeLabel: 'Ventures',
      description:
        'Awards high-conviction founders transforming emerging markets with resilient business models and inclusive growth.',
      eligibilityCriteria:
        'Founders or co-founders of ventures operational for at least 18 months with demonstrable customer traction.',
      accentColor: '#FB7185',
      displayOrder: 6,
      isActive: true,
      createdBy: admin._id,
    },
    {
      title: 'Lifetime Cultural Heritage Honor',
      badgeLabel: 'Legacy',
      description:
        'An invitation-only archived honor celebrating multi-decade preservation of endangered art forms and oral histories.',
      eligibilityCriteria:
        'Minimum 25 years of documented cultural stewardship (Currently archived for Cycle II).',
      accentColor: '#C59B27',
      displayOrder: 7,
      isActive: false,
      createdBy: admin._id,
    },
  ]);

  const [visionary, prodigy, frontierTech, creativeArts, sustainability, ventures] =
    categories;

  console.log('[Seed] Creating 12 Fictional Sample Nominations...');
  const nominationsData = [
    {
      nominationId: 'OCAI-2026-000001',
      submittedBy: sampleUsers[0]._id,
      nominateFor: 'Self' as const,
      nomineeName: 'Aarav Mehta',
      awardCategory: frontierTech._id,
      ageGroup: '26-40' as const,
      mobile: '+91 98201 55102',
      email: 'aarav.mehta@example.org',
      socialMediaUrl: 'https://linkedin.com/in/aarav-mehta-demo',
      biography:
        'Lead robotics architect behind open-source agricultural autonomy stacks deployed across 140 cooperative farms, reducing water waste by 38%.',
      status: 'Accepted' as const,
      adminRemarks: 'Verified open-source telemetry and strong jury endorsement.',
      reviewedBy: admin._id,
      reviewedAt: new Date('2026-10-15T10:30:00Z'),
    },
    {
      nominationId: 'OCAI-2026-000002',
      submittedBy: sampleUsers[0]._id,
      nominateFor: 'Someone' as const,
      nomineeName: 'Ananya Rao',
      awardCategory: prodigy._id,
      ageGroup: '8-17' as const,
      mobile: '+91 98201 99412',
      email: 'ananya.rao.youth@example.org',
      socialMediaUrl: 'https://github.com/ananya-rao-demo',
      biography:
        'At age 14, Ananya built a low-cost solar water quality sensor kit adopted by 18 rural schools for daily STEM citizen-science labs.',
      guardianInfo: {
        name: 'Kavita Rao',
        relationship: 'Mother',
        mobile: '+91 98201 99410',
        email: 'kavita.rao.guardian@example.org',
      },
      status: 'Accepted' as const,
      adminRemarks: 'Outstanding minor innovation dossier; guardian verification complete.',
      reviewedBy: admin._id,
      reviewedAt: new Date('2026-10-18T14:20:00Z'),
    },
    {
      nominationId: 'OCAI-2026-000003',
      submittedBy: sampleUsers[1]._id,
      nominateFor: 'Self' as const,
      nomineeName: 'Elena Rostova',
      awardCategory: sustainability._id,
      ageGroup: '26-40' as const,
      mobile: '+41 44 580 2219',
      email: 'elena.rostova@example.org',
      socialMediaUrl: 'https://linkedin.com/in/elena-rostova-demo',
      biography:
        'Founder of Helios Climate Initiative, pioneering modular thermal-storage microgrids for alpine municipalities transitioning off diesel.',
      status: 'Pending' as const,
      adminRemarks: '',
    },
    {
      nominationId: 'OCAI-2026-000004',
      submittedBy: sampleUsers[1]._id,
      nominateFor: 'Someone' as const,
      nomineeName: 'Mateo Silva',
      awardCategory: visionary._id,
      ageGroup: '41+' as const,
      mobile: '+55 11 98765 4321',
      email: 'mateo.silva@example.org',
      socialMediaUrl: 'https://x.com/mateosilva_demo',
      biography:
        'Directed the Atlantic Corridor Coalition connecting 22 coastal cities under unified ocean-plastic recovery infrastructure.',
      status: 'Accepted' as const,
      adminRemarks: 'Shortlisted for final Gala presentation.',
      reviewedBy: admin._id,
      reviewedAt: new Date('2026-10-20T09:00:00Z'),
    },
    {
      nominationId: 'OCAI-2026-000005',
      submittedBy: sampleUsers[2]._id,
      nominateFor: 'Self' as const,
      nomineeName: 'Marcus Chen',
      awardCategory: creativeArts._id,
      ageGroup: '26-40' as const,
      mobile: '+65 9123 4480',
      email: 'marcus.chen@example.org',
      socialMediaUrl: 'https://vimeo.com/marcuschen-demo',
      biography:
        'Creative director behind "Glass Horizon", an interactive spatial-audio documentary exhibited across Singapore, Tokyo, and Zurich.',
      status: 'Pending' as const,
      adminRemarks: '',
    },
    {
      nominationId: 'OCAI-2026-000006',
      submittedBy: sampleUsers[2]._id,
      nominateFor: 'Someone' as const,
      nomineeName: 'Nadia Okafor',
      awardCategory: ventures._id,
      ageGroup: '18-25' as const,
      mobile: '+234 803 555 0199',
      email: 'nadia.okafor@example.org',
      socialMediaUrl: 'https://linkedin.com/in/nadia-okafor-demo',
      biography:
        'Co-founder of cold-chain logistics platform FreshVault serving over 3,200 smallholder produce cooperatives with zero-emission pods.',
      status: 'Accepted' as const,
      adminRemarks: 'Compelling unit economics and verifiable social impact.',
      reviewedBy: admin._id,
      reviewedAt: new Date('2026-10-22T11:45:00Z'),
    },
    {
      nominationId: 'OCAI-2026-000007',
      submittedBy: sampleUsers[3]._id,
      nominateFor: 'Someone' as const,
      nomineeName: 'Liam Gallagher-Kerr',
      awardCategory: prodigy._id,
      ageGroup: '8-17' as const,
      mobile: '+353 87 555 0144',
      email: 'liam.kerr.youth@example.org',
      socialMediaUrl: 'https://instagram.com/liamkerr.art.demo',
      biography:
        '16-year-old acoustic composer and AI-braille music software creator empowering visually impaired youth orchestras across Dublin.',
      guardianInfo: {
        name: 'Seamus Kerr',
        relationship: 'Father',
        mobile: '+353 87 555 0100',
        email: 'seamus.kerr.guardian@example.org',
      },
      status: 'Pending' as const,
      adminRemarks: 'Awaiting jury panel scoring.',
    },
    {
      nominationId: 'OCAI-2026-000008',
      submittedBy: sampleUsers[3]._id,
      nominateFor: 'Self' as const,
      nomineeName: 'Priya Nair',
      awardCategory: sustainability._id,
      ageGroup: '41+' as const,
      mobile: '+91 98450 77310',
      email: 'priya.nair@example.org',
      socialMediaUrl: 'https://linkedin.com/in/priya-nair-demo',
      biography:
        'Spearheaded urban wetland restoration projects across three metropolitan basins, restoring native biodiversity and flood buffers.',
      status: 'Rejected' as const,
      adminRemarks:
        'Supporting audit documents were from 2021; please resubmit with 2024-2026 impact metrics.',
      reviewedBy: admin._id,
      reviewedAt: new Date('2026-10-24T16:10:00Z'),
    },
    {
      nominationId: 'OCAI-2026-000009',
      submittedBy: sampleUsers[4]._id,
      nominateFor: 'Self' as const,
      nomineeName: 'Lucas Moreau',
      awardCategory: creativeArts._id,
      ageGroup: '18-25' as const,
      mobile: '+33 6 12 45 89 00',
      email: 'lucas.moreau@example.org',
      socialMediaUrl: 'https://behance.net/lucasmoreau-demo',
      biography:
        'Procedural projection-mapping artist transforming historic civic facades into real-time climate data canvases.',
      status: 'Accepted' as const,
      adminRemarks: 'Unanimous creative jury selection.',
      reviewedBy: admin._id,
      reviewedAt: new Date('2026-10-25T13:05:00Z'),
    },
    {
      nominationId: 'OCAI-2026-000010',
      submittedBy: sampleUsers[4]._id,
      nominateFor: 'Someone' as const,
      nomineeName: 'Chloe Takahashi',
      awardCategory: frontierTech._id,
      ageGroup: '26-40' as const,
      mobile: '+81 90 5555 0182',
      email: 'chloe.takahashi@example.org',
      socialMediaUrl: 'https://github.com/chloe-takahashi-demo',
      biography:
        'Principal researcher developing deterministic safety verification layers for medical robotics and autonomous surgical assistants.',
      status: 'Pending' as const,
      adminRemarks: '',
    },
    {
      nominationId: 'OCAI-2026-000011',
      submittedBy: sampleUsers[5]._id,
      nominateFor: 'Self' as const,
      nomineeName: 'Zara Al-Mansoor',
      awardCategory: ventures._id,
      ageGroup: '26-40' as const,
      mobile: '+971 50 442 8811',
      email: 'zara.almansoor@example.org',
      socialMediaUrl: 'https://linkedin.com/in/zara-almansoor-demo',
      biography:
        'Built Crescent Ventures micro-manufacturing network enabling female artisans in MENA to export sustainable textiles globally.',
      status: 'Pending' as const,
      adminRemarks: '',
    },
    {
      nominationId: 'OCAI-2026-000012',
      submittedBy: sampleUsers[5]._id,
      nominateFor: 'Someone' as const,
      nomineeName: 'Devon Brooks',
      awardCategory: visionary._id,
      ageGroup: '18-25' as const,
      mobile: '+1 312 555 0174',
      email: 'devon.brooks@example.org',
      socialMediaUrl: 'https://x.com/devonbrooks_demo',
      biography:
        'Launched an international civic-tech fellowship linking 60 municipal governments with open accessibility engineering teams.',
      status: 'Rejected' as const,
      adminRemarks:
        'Does not yet meet the 5-year cross-border leadership threshold for Global Visionary; recommended for Emerging Young Prodigy.',
      reviewedBy: admin._id,
      reviewedAt: new Date('2026-10-27T17:40:00Z'),
    },
  ];

  const enrichedNominations = nominationsData.map((item, idx) => {
    const submittedAt = new Date(Date.UTC(2026, 9, 10 + idx, 9, 0, 0));
    const trail: Array<{
      status: 'Pending' | 'Accepted' | 'Rejected';
      changedBy: typeof admin._id;
      remarks: string;
      timestamp: Date;
    }> = [
      {
        status: 'Pending',
        changedBy: item.submittedBy,
        remarks: 'Nomination submitted and queued for jury review.',
        timestamp: submittedAt,
      },
    ];

    let juryScore:
      | { innovation: number; impact: number; clarity: number; composite: number }
      | undefined;

    if (item.status === 'Accepted') {
      const innovation = 8 + (idx % 3);
      const impact = 9;
      const clarity = 8 + ((idx + 1) % 2);
      juryScore = {
        innovation,
        impact,
        clarity,
        composite: Number(((innovation + impact + clarity) / 3).toFixed(2)),
      };
      trail.push({
        status: 'Accepted' as const,
        changedBy: admin._id,
        remarks: item.adminRemarks || 'Shortlisted by OCAI Grand Jury.',
        timestamp: item.reviewedAt || new Date(),
      });
    } else if (item.status === 'Rejected') {
      juryScore = { innovation: 5, impact: 5, clarity: 6, composite: 5.33 };
      trail.push({
        status: 'Rejected' as const,
        changedBy: admin._id,
        remarks: item.adminRemarks || 'Did not meet Cycle 2026 threshold.',
        timestamp: item.reviewedAt || new Date(),
      });
    }

    return {
      ...item,
      ...(juryScore ? { juryScore } : {}),
      auditTrail: trail,
    };
  });

  await Nomination.create(enrichedNominations);
  await Counter.findOneAndUpdate(
    { key: 'ocai_2026_nomination' },
    { $set: { seq: enrichedNominations.length } },
    { upsert: true }
  );

  console.log('[Seed] Successfully seeded OCAI Awards 2026 database!');
  console.log('[Seed] Credentials:');
  console.log('  Admin -> admin@ocaiawards2026.org / Admin@2026!');
  console.log('  Jury  -> jury@ocaiawards2026.org  / Jury@2026!');
  console.log('  User  -> aarav.mehta@example.org   / User@2026!');
}

if (require.main === module) {
  connectDatabase(env.mongodbUri)
    .then(() => runSeed())
    .then(async () => {
      await disconnectDatabase();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('[Seed Error]', err);
      await disconnectDatabase();
      process.exit(1);
    });
}
