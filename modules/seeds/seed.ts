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

  console.log('[Seed] Creating Admin and single User account...');
  const admin = await User.create({
    name: 'Admin',
    email: 'admin@ocaiawards2026.org',
    password: 'Admin@2026!',
    mobile: '+1 415 555 0101',
    organization: 'OCAI Global Secretariat',
    role: 'admin',
  });

  const sampleUser = await User.create({
    name: 'User',
    email: 'user@ocaiawards2026.org',
    password: 'User@2026!',
    mobile: '+91 98201 55102',
    organization: 'OCAI Nominee Portal',
    role: 'user',
  });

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

  const [visionary] = categories;

  console.log('[Seed] Creating single Sample Nomination...');
  const nominationsData = [
    {
      nominationId: 'OCAI-2026-000001',
      submittedBy: sampleUser._id,
      nominateFor: 'Someone' as const,
      nomineeName: 'Nominee',
      awardCategory: visionary._id,
      ageGroup: '26-40' as const,
      mobile: '+91 98201 55102',
      email: 'nominee@ocaiawards2026.org',
      socialMediaUrl: 'https://linkedin.com/in/ocai-nominee',
      biography:
        'Verified OCAI 2026 nominee recognized for cross-border leadership, measurable community impact, and high-integrity innovation initiatives.',
      status: 'Accepted' as const,
      adminRemarks: 'Verified dossier and shortlisted by the OCAI 2026 evaluation panel.',
      reviewedBy: admin._id,
      reviewedAt: new Date('2026-10-15T10:30:00Z'),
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
        remarks: 'Nomination submitted and queued for panel review.',
        timestamp: submittedAt,
      },
    ];

    let juryScore:
      | { innovation: number; impact: number; clarity: number; composite: number }
      | undefined;

    if (item.status === 'Accepted') {
      const innovation = 9;
      const impact = 9;
      const clarity = 9;
      juryScore = {
        innovation,
        impact,
        clarity,
        composite: 9,
      };
      trail.push({
        status: 'Accepted' as const,
        changedBy: admin._id,
        remarks: item.adminRemarks || 'Shortlisted by OCAI Evaluation Panel.',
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
  console.log('  User  -> user@ocaiawards2026.org  / User@2026!');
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
