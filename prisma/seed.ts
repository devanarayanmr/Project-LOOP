import { PrismaClient, Role, Sentiment, FeedbackStatus } from "@prisma/client";
import * as bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Starting database seeding...");

  // 1. Enable pgvector extension
  try {
    await prisma.$executeRawUnsafe(`CREATE EXTENSION IF NOT EXISTS vector;`);
    console.log("pgvector extension checked/enabled.");
  } catch (error) {
    console.warn("Could not enable pgvector extension automatically. Ensure your database supports it.", error);
  }

  // 1b. Clean existing data
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE "Workspace" CASCADE;`);
  console.log("Cleared existing tables.");

  // 2. Create Demo Workspace
  const workspace = await prisma.workspace.create({
    data: {
      name: "Acme Corp Feedback Hub",
    },
  });
  console.log(`Created workspace: ${workspace.name} (${workspace.id})`);

  // 3. Create Demo Users
  const passwordHash = bcrypt.hashSync("Password123", 10);

  const admin = await prisma.user.create({
    data: {
      name: "Alex Admin",
      email: "admin@loop.com",
      passwordHash,
      role: Role.ADMIN,
      workspaceId: workspace.id,
    },
  });

  const analyst = await prisma.user.create({
    data: {
      name: "Anna Analyst",
      email: "analyst@loop.com",
      passwordHash,
      role: Role.ANALYST,
      workspaceId: workspace.id,
    },
  });

  const viewer = await prisma.user.create({
    data: {
      name: "Victor Viewer",
      email: "viewer@loop.com",
      passwordHash,
      role: Role.VIEWER,
      workspaceId: workspace.id,
    },
  });

  console.log("Created users:");
  console.log(`- Admin: admin@loop.com (Alex Admin)`);
  console.log(`- Analyst: analyst@loop.com (Anna Analyst)`);
  console.log(`- Viewer: viewer@loop.com (Victor Viewer)`);

  // 4. Create Standard Themes
  const themesData = [
    { name: "Onboarding", description: "First-time user experience, setup, and registration flow.", color: "indigo" },
    { name: "Performance", description: "Speed, latency, loading times, and API responsiveness.", color: "emerald" },
    { name: "Billing", description: "Pricing, subscription plans, invoices, and payment issues.", color: "amber" },
    { name: "Mobile Experience", description: "Mobile responsiveness, responsive design, and iOS/Android usability.", color: "violet" },
    { name: "Dashboard", description: "Charts, tables, filters, data density, and visualization clarity.", color: "sky" },
    { name: "Authentication", description: "Login, signup, password resets, and Single Sign-On (SSO).", color: "slate" },
    { name: "Exports", description: "CSV, PDF, JSON data downloads and export reports.", color: "cyan" },
    { name: "Integrations", description: "Webhooks, API keys, slack connection, and database syncs.", color: "pink" },
    { name: "Customer Support", description: "Support agent responsiveness, help documentation, and resolution times.", color: "blue" },
    { name: "Pricing", description: "Cost, value for money, and comparison with competitors.", color: "yellow" },
    { name: "Requested Features", description: "New features, updates, or enhancements requested by customers.", color: "orange" },
  ];

  const themes: Record<string, any> = {};
  for (const t of themesData) {
    const createdTheme = await prisma.theme.create({
      data: {
        name: t.name,
        description: t.description,
        color: t.color,
        workspaceId: workspace.id,
      },
    });
    themes[t.name] = createdTheme;
  }
  console.log(`Created ${Object.keys(themes).length} themes.`);

  // 5. Generate 120 Realistic Feedback Records
  const channels = ["Support Ticket", "App Store", "NPS Survey", "Sales Call", "Community Post"];
  
  // A collection of specific feedback templates to create highly realistic and useful data
  const feedbackTemplates = [
    // Onboarding
    {
      content: "The new interactive walkthrough made setting up my project so simple! Best onboarding I've seen in a B2B SaaS.",
      channel: "NPS Survey",
      sentiment: Sentiment.POS,
      sentimentScore: 0.9,
      themeName: "Onboarding",
      customerLabel: "Enterprise Admin",
      sourceRef: "NPS-8472"
    },
    {
      content: "Onboarding instructions are quite confusing. I got stuck trying to connect my data source on step 2, and there was no help button.",
      channel: "Support Ticket",
      sentiment: Sentiment.NEG,
      sentimentScore: -0.7,
      themeName: "Onboarding",
      customerLabel: "Free Trial User",
      sourceRef: "TKT-1002"
    },
    {
      content: "Setting up was okay, but I wish the onboarding guide didn't block the screen so much. Let me skip it.",
      channel: "Community Post",
      sentiment: Sentiment.NEU,
      sentimentScore: -0.1,
      themeName: "Onboarding",
      customerLabel: "Developer",
      sourceRef: "POST-501"
    },
    // Performance
    {
      content: "The app has become noticeably faster after the last update. Loading lists is practically instantaneous now. Kudos to the engineering team!",
      channel: "App Store",
      sentiment: Sentiment.POS,
      sentimentScore: 0.95,
      themeName: "Performance",
      customerLabel: "Pro User",
      sourceRef: "APP-593"
    },
    {
      content: "The loading spinner takes forever when trying to view the dashboard. Sometimes it just times out with an error. Speed is a huge blocker for us.",
      channel: "Support Ticket",
      sentiment: Sentiment.NEG,
      sentimentScore: -0.85,
      themeName: "Performance",
      customerLabel: "Enterprise Buyer",
      sourceRef: "TKT-1003"
    },
    {
      content: "Response times fluctuate during peak hours. Around 2 PM EST it gets quite sluggish, but it is normal in the mornings.",
      channel: "NPS Survey",
      sentiment: Sentiment.NEU,
      sentimentScore: 0.0,
      themeName: "Performance",
      customerLabel: "Product Manager",
      sourceRef: "NPS-3829"
    },
    // Billing
    {
      content: "We were double-billed this month and need an immediate refund. It seems the coupon code we used during renewal was not applied correctly.",
      channel: "Support Ticket",
      sentiment: Sentiment.NEG,
      sentimentScore: -0.9,
      themeName: "Billing",
      customerLabel: "Premium Client",
      sourceRef: "TKT-1004"
    },
    {
      content: "I love the self-serve billing portal. Changing credit cards and downloading PDF invoices takes just a few seconds.",
      channel: "NPS Survey",
      sentiment: Sentiment.POS,
      sentimentScore: 0.8,
      themeName: "Billing",
      customerLabel: "Small Biz Owner",
      sourceRef: "NPS-4832"
    },
    {
      content: "Pricing plan levels are confusing. What is the difference between standard and pro if I only have 5 users?",
      channel: "Sales Call",
      sentiment: Sentiment.NEU,
      sentimentScore: 0.0,
      themeName: "Billing",
      customerLabel: "Prospect Client",
      sourceRef: "CALL-208"
    },
    // Mobile Experience
    {
      content: "The mobile app is basically unusable. The table columns are cut off and I cannot click the filter dropdowns at all.",
      channel: "App Store",
      sentiment: Sentiment.NEG,
      sentimentScore: -0.8,
      themeName: "Mobile Experience",
      customerLabel: "Mobile User",
      sourceRef: "APP-329"
    },
    {
      content: "Surprised at how well the responsive dashboard works on my mobile phone browser. A perfect companion when I'm away from my desk.",
      channel: "Community Post",
      sentiment: Sentiment.POS,
      sentimentScore: 0.85,
      themeName: "Mobile Experience",
      customerLabel: "Operations Manager",
      sourceRef: "POST-894"
    },
    // Dashboard
    {
      content: "The dashboard is beautiful and has great metrics, but it is missing a way to compare the current month with the previous month directly.",
      channel: "NPS Survey",
      sentiment: Sentiment.NEU,
      sentimentScore: 0.2,
      themeName: "Dashboard",
      customerLabel: "Analytics Lead",
      sourceRef: "NPS-743"
    },
    {
      content: "Charts are extremely slow to load when I filter for more than 30 days. Sometimes they render blank.",
      channel: "Support Ticket",
      sentiment: Sentiment.NEG,
      sentimentScore: -0.6,
      themeName: "Dashboard",
      customerLabel: "Power User",
      sourceRef: "TKT-1005"
    },
    // Authentication
    {
      content: "Setting up Google SSO took less than five minutes. Our security team is extremely pleased with the SAML integration.",
      channel: "Sales Call",
      sentiment: Sentiment.POS,
      sentimentScore: 0.9,
      themeName: "Authentication",
      customerLabel: "VP Security",
      sourceRef: "CALL-948"
    },
    {
      content: "Why do I have to log in every single day? The 'Remember Me' check box doesn't seem to work, which is super annoying.",
      channel: "App Store",
      sentiment: Sentiment.NEG,
      sentimentScore: -0.5,
      themeName: "Authentication",
      customerLabel: "Daily User",
      sourceRef: "APP-281"
    },
    // Customer Support
    {
      content: "Your support team was fantastic! They resolved my API routing issues within an hour of submitting my ticket.",
      channel: "Support Ticket",
      sentiment: Sentiment.POS,
      sentimentScore: 0.98,
      themeName: "Customer Support",
      customerLabel: "Developer",
      sourceRef: "TKT-1006"
    },
    {
      content: "Support was very slow. It took three days to get a template response that didn't even address my actual technical question.",
      channel: "Support Ticket",
      sentiment: Sentiment.NEG,
      sentimentScore: -0.75,
      themeName: "Customer Support",
      customerLabel: "Admin User",
      sourceRef: "TKT-1007"
    },
    // Requested Features & Integrations
    {
      content: "We desperately need a direct Slack integration so we can get real-time alerts whenever a new negative review is processed.",
      channel: "Community Post",
      sentiment: Sentiment.NEU,
      sentimentScore: 0.1,
      themeName: "Requested Features",
      customerLabel: "Product Lead",
      sourceRef: "POST-901"
    },
    {
      content: "Is there a Microsoft Teams integration? Our company relies on it and we would love to connect the analytics alerts directly.",
      channel: "Sales Call",
      sentiment: Sentiment.NEU,
      sentimentScore: 0.0,
      themeName: "Integrations",
      customerLabel: "Procurement Mgr",
      sourceRef: "CALL-882"
    }
  ];

  // Base list of filler comments to reach 120 items
  const templatesByTheme: Record<string, { pos: string[]; neg: string[]; neu: string[] }> = {
    "Onboarding": {
      pos: [
        "Onboarding walkthrough was extremely engaging.",
        "Loved the tutorial! Very clean setup process.",
        "Sign up flow was straightforward and painless.",
        "Interactive tooltips during first login are top-tier."
      ],
      neg: [
        "Got stuck in a redirection loop right after verifying my email address.",
        "The wizard crashed and I had to start the setup from the beginning.",
        "Onboarding video links are broken.",
        "Too many configuration steps required just to get a basic graph."
      ],
      neu: [
        "Onboarding was okay. Standard walkthrough.",
        "The tutorial was fine, but let me skip it next time.",
        "A bit wordy, but guides you through the initial steps.",
        "Could use more screenshots during setup."
      ]
    },
    "Performance": {
      pos: [
        "Speed is fantastic compared to competitor tools.",
        "API calls return in under 100ms. Exceptional engineering.",
        "Page changes are fluid and fast.",
        "Real-time sync works immediately without lags."
      ],
      neg: [
        "Extremely laggy when loading large datasets.",
        "The site frequently freezes during data exports.",
        "Query timeouts occur when fetching historical records.",
        "It takes 5 seconds just to load the login screen."
      ],
      neu: [
        "Performance is average. Not fast, not slow.",
        "Loads okay on desktop, but slow on older machines.",
        "Occasionally delays during dashboard load.",
        "Speed is acceptable for daily use."
      ]
    },
    "Billing": {
      pos: [
        "Invoicing is clear and well-detailed.",
        "Applying coupons worked instantly.",
        "Upgrading plan was a single click.",
        "The checkout system is highly secure and easy."
      ],
      neg: [
        "Incorrect tier change charges applied without warning.",
        "Failed to process my valid corporate credit card.",
        "Cannot download PDF receipts for past invoices.",
        "Hidden fees showed up on my card bill."
      ],
      neu: [
        "Billing cycles are regular.",
        "Standard pricing pages, no surprises.",
        "Billing support answered my currency question eventually.",
        "Allows payment by credit card and wire."
      ]
    },
    "Mobile Experience": {
      pos: [
        "The web view works surprisingly well on my iPad.",
        "Great experience logging in from safari mobile.",
        "UI adjusts beautifully to smaller display resolutions.",
        "Can check basic metrics on the go from my mobile browser."
      ],
      neg: [
        "The charts do not render on iOS devices.",
        "Cannot click table elements on Android Chrome.",
        "Sidebar overlaps content when viewed in portrait mode.",
        "Buttons are too small to touch on screen."
      ],
      neu: [
        "Mobile layout is okay but desktop is much better.",
        "Adequate for viewing, not great for editing data.",
        "Functional, but needs some optimization.",
        "Requires horizontal scrolling on standard phone screen."
      ]
    },
    "Dashboard": {
      pos: [
        "Charts are very clean and colors are visually pleasing.",
        "The widget customization is exactly what we needed.",
        "Filtering controls are highly responsive.",
        "Love the data density on the analytics landing page."
      ],
      neg: [
        "The graphs lack clear unit markers or labels.",
        "Dashboard widgets cannot be rearranged or resized.",
        "Pie chart slices overlap each other when many items exist.",
        "Hard to read the legend text on dark background."
      ],
      neu: [
        "Dashboard shows relevant stats but has too many cards.",
        "Nice layout, standard metrics are visible.",
        "Provides basic overview charts.",
        "The cards are clean, standard data presentation."
      ]
    },
    "Authentication": {
      pos: [
        "Two-factor authentication setup was seamless.",
        "SSO login saves our team a lot of time.",
        "Password reset email arrived instantly.",
        "Session persistence is configured perfectly."
      ],
      neg: [
        "Locked out of my account because 2FA codes fail to verify.",
        "SSO SAML configuration errors out continuously.",
        "Login form crashes on older Firefox browsers.",
        "Session expires too quickly, forcing frequent re-logins."
      ],
      neu: [
        "Standard login, requires password and MFA.",
        "SSO is available only on premium tiers.",
        "Passwords require typical complex character criteria.",
        "Authentication is normal."
      ]
    },
    "Exports": {
      pos: [
        "CSV export includes all metadata fields properly.",
        "PDF report generation has a beautiful layout.",
        "Excel download runs fast even with huge datasets.",
        "Easy to integrate exported JSON in our BI tools."
      ],
      neg: [
        "Exported CSV columns are mismatched and misaligned.",
        "PDF exports cut off text headers.",
        "Data export fails if dataset size exceeds 500 rows.",
        "JSON download is missing the customer label field."
      ],
      neu: [
        "Exports are in standard CSV format.",
        "Takes about a minute to mail the PDF.",
        "Basic CSV and JSON are supported.",
        "File exports function as expected."
      ]
    },
    "Integrations": {
      pos: [
        "Webhook triggers are highly reliable.",
        "The Slack alert connector is a game changer.",
        "Connecting HubSpot database took seconds.",
        "API docs are very clear with copy-pasteable examples."
      ],
      neg: [
        "Webhooks fail with silent 500 errors.",
        "Zapier integration frequently disconnects.",
        "Connecting Jira throws authorization errors.",
        "The API rate limit is too restrictive for our volume."
      ],
      neu: [
        "Slack integration is supported, Teams is not.",
        "Integrates with HubSpot for syncing feedback.",
        "Standard REST API endpoints are available.",
        "Requires manual copy of token key."
      ]
    },
    "Customer Support": {
      pos: [
        "Support agents went above and beyond to help.",
        "Help docs contain short, very useful video clips.",
        "Live chat widget is staffed by real helpful engineers.",
        "Issue was resolved on the first interaction."
      ],
      neg: [
        "Documentation is outdated and references removed features.",
        "Live chat is just an automated bot that repeats useless links.",
        "Support closed my critical ticket without resolving it.",
        "Support replies took 48 hours for an outage issue."
      ],
      neu: [
        "Support answers eventually.",
        "Help center articles are brief but cover basic usage.",
        "Got standard troubleshooting suggestions.",
        "Tickets are tracked in a portal."
      ]
    },
    "Pricing": {
      pos: [
        "Excellent value for the features provided.",
        "Startup plan is very generous and affordable.",
        "ROI is clear after just a few weeks of use.",
        "Fair pricing compared to other AI tools."
      ],
      neg: [
        "Too expensive for small teams and startups.",
        "Pricing tier jumps are too large. Need a middle plan.",
        "Paying per ingest record feels like a penalty on growth.",
        "Overage rates are extremely high."
      ],
      neu: [
        "Pricing is on par with the market.",
        "Standard B2B SaaS pricing scale.",
        "Has a free trial tier.",
        "Add-ons cost extra."
      ]
    },
    "Requested Features": {
      pos: [
        "Looking forward to the upcoming filters update.",
        "Excited to try out the new reporting layouts.",
        "Glad the product roadmap is public and interactive.",
        "Nice to see frequent new releases."
      ],
      neg: [
        "Desperately waiting for dark mode support.",
        "Missing a way to merge duplicate feedback items.",
        "Needs bulk edit actions for inbox triage.",
        "No way to customize alert thresholds."
      ],
      neu: [
        "Roadmap lists several planned connections.",
        "Suggested some UI tweaks to the team.",
        "Would love to see custom email reports.",
        "A feature request was submitted."
      ]
    }
  };

  // Build list of items
  const finalFeedbackList: Array<{
    content: string;
    channel: string;
    sourceRef: string | null;
    customerLabel: string | null;
    sentiment: Sentiment;
    sentimentScore: number;
    status: FeedbackStatus;
    createdAt: Date;
    themeName: string;
  }> = [];

  // First, push our hand-crafted templates
  for (const t of feedbackTemplates) {
    // Generate a random date in the last 30 days
    const daysAgo = Math.floor(Math.random() * 30);
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    
    // Random status
    const rand = Math.random();
    const status = rand > 0.6 ? FeedbackStatus.ACTIONED : rand > 0.2 ? FeedbackStatus.REVIEWED : FeedbackStatus.NEW;

    finalFeedbackList.push({
      content: t.content,
      channel: t.channel,
      sourceRef: t.sourceRef,
      customerLabel: t.customerLabel,
      sentiment: t.sentiment,
      sentimentScore: t.sentimentScore,
      status,
      createdAt: date,
      themeName: t.themeName
    });
  }

  // Next, populate up to 130 items using our filler templates to make the data rich
  const themeNames = Object.keys(templatesByTheme);
  let idCounter = 1000;
  
  while (finalFeedbackList.length < 130) {
    const themeName = themeNames[Math.floor(Math.random() * themeNames.length)];
    const templates = templatesByTheme[themeName];
    
    // Choose sentiment distribution
    const rand = Math.random();
    let sentiment: Sentiment = Sentiment.NEU;
    let score = 0.0;
    let text = "";
    
    if (rand < 0.4) {
      sentiment = Sentiment.POS;
      score = 0.5 + Math.random() * 0.5; // 0.5 to 1.0
      text = templates.pos[Math.floor(Math.random() * templates.pos.length)];
    } else if (rand < 0.75) {
      sentiment = Sentiment.NEG;
      score = -1.0 + Math.random() * 0.5; // -1.0 to -0.5
      text = templates.neg[Math.floor(Math.random() * templates.neg.length)];
    } else {
      sentiment = Sentiment.NEU;
      score = -0.2 + Math.random() * 0.4; // -0.2 to 0.2
      text = templates.neu[Math.floor(Math.random() * templates.neu.length)];
    }

    const channel = channels[Math.floor(Math.random() * channels.length)];
    const daysAgo = Math.floor(Math.random() * 30);
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    
    // Custom label
    const labels = ["Pro User", "SMB Admin", "Free Trial", "Enterprise Manager", "Developer", "VP Operations"];
    const customerLabel = Math.random() > 0.2 ? labels[Math.floor(Math.random() * labels.length)] : null;
    
    // Status
    const statusRand = Math.random();
    const status = statusRand > 0.6 ? FeedbackStatus.ACTIONED : statusRand > 0.25 ? FeedbackStatus.REVIEWED : FeedbackStatus.NEW;
    
    idCounter++;

    finalFeedbackList.push({
      content: text,
      channel,
      sourceRef: `REF-${idCounter}`,
      customerLabel,
      sentiment,
      sentimentScore: parseFloat(score.toFixed(2)),
      status,
      createdAt: date,
      themeName
    });
  }

  // 6. Bulk Insert Feedbacks & Map FeedbackThemes
  console.log(`Prepared ${finalFeedbackList.length} feedback items. Committing to database...`);
  
  for (const item of finalFeedbackList) {
    const feedback = await prisma.feedback.create({
      data: {
        content: item.content,
        channel: item.channel,
        sourceRef: item.sourceRef,
        customerLabel: item.customerLabel,
        sentiment: item.sentiment,
        sentimentScore: item.sentimentScore,
        status: item.status,
        createdAt: item.createdAt,
        workspaceId: workspace.id,
      },
    });

    // Link theme
    const themeObj = themes[item.themeName];
    if (themeObj) {
      await prisma.feedbackTheme.create({
        data: {
          feedbackId: feedback.id,
          themeId: themeObj.id,
          confidence: 0.8 + Math.random() * 0.2, // 0.8 to 1.0
        },
      });
    }
  }

  console.log("Seeding completed successfully.");
}

main()
  .catch((e) => {
    console.error("Error running seed script:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
