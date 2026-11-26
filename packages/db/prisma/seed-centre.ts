// packages/db/prisma/seed-centre.ts
import type { PrismaClient } from '@prisma/client';

export async function seedCentreData(prisma: PrismaClient, siteId: string) {
  console.log('🏫 Seeding CITC Centre Profile & Sample Collections (Doc 16)...');

  // 1. SiteSetting.centre & SiteSetting.modules
  await prisma.siteSetting.update({
    where: { siteId },
    data: {
      centre: {
        name: 'Ahmedabad',
        fullName: 'CITC Ahmedabad',
        city: 'Ahmedabad',
        area: 'Navrangpura',
        shortDescription:
          'CITC Ahmedabad is an industry-led IT training centre in Navrangpura offering Full-Stack Development, Python, Data Analytics, and Cloud courses with live projects and placement support.',
        yearOpened: 2018,
        address: {
          street: '3rd Floor, Sapphire Complex, C.G. Road',
          area: 'Navrangpura',
          city: 'Ahmedabad',
          state: 'Gujarat',
          pin: '380009',
        },
        phones: ['+91 98765 43210'],
        whatsappNumber: '+919876543210',
        email: 'ahmedabad@citc.in',
        leadResponsePromise: 'We call back within 2 working hours',
        hours: {
          mon: '9 AM – 8 PM',
          tue: '9 AM – 8 PM',
          wed: '9 AM – 8 PM',
          thu: '9 AM – 8 PM',
          fri: '9 AM – 8 PM',
          sat: '9 AM – 6 PM',
        },
        runBy: {
          name: 'Rajesh Sharma',
          designation: 'Centre Head & Principal Mentor',
          bio: '14+ years building enterprise software and mentoring 1,500+ IT graduates in Gujarat.',
        },
        googleRating: {
          rating: 4.8,
          reviewCount: 200,
          asOfDate: '2026-11-01',
          placesApiSync: false,
        },
        nearbyCentres: [
          { name: 'Gandhinagar', city: 'Gandhinagar', url: 'https://gandhinagar.citc.in', distance: '24 km away' },
          { name: 'Vadodara', city: 'Vadodara', url: 'https://vadodara.citc.in', distance: '110 km away' },
        ],
      },
      modules: {
        subjects: true,
        courses: true,
        batches: true,
        team: true,
        placements: true,
        reviews: true,
        events: true,
        gallery: true,
        blog: true,
        faqs: true,
        digitalServices: true,
        locations: true,
        industries: false,
        portfolio: false,
        technologies: false,
        pricingPlans: false,
        awards: false,
      },
    },
  });

  // 2. Counselling Form (locked key: 'counselling')
  await prisma.form.upsert({
    where: { siteId_key: { siteId, key: 'counselling' } },
    update: {
      name: 'Book Free Counselling',
    },
    create: {
      siteId,
      key: 'counselling',
      name: 'Book Free Counselling',
      fields: [
        { name: 'name', label: 'Full Name', type: 'text', required: true, width: 'full' },
        { name: 'mobile', label: 'Mobile Number', type: 'phone', required: true, width: 'full' },
        { name: 'courseInterest', label: 'Course of Interest', type: 'select', required: false, width: 'full' },
        { name: 'consentGiven', label: 'Consent', type: 'checkbox', required: true, width: 'full' },
      ],
      settings: {
        recipients: ['ahmedabad@citc.in'],
        successMessage: 'Thank you! Our career counsellor will call you within 2 working hours.',
        storeSubmissions: true,
      },
    },
  });

  // 3. Subjects (3 sample subjects)
  const subjectsData = [
    { title: 'Software Development', slug: 'software-development', icon: 'Code2', sortOrder: 1 },
    { title: 'Data & AI', slug: 'data-ai', icon: 'BarChart3', sortOrder: 2 },
    { title: 'Cloud & DevOps', slug: 'cloud-devops', icon: 'Cloud', sortOrder: 3 },
  ];

  const subjectMap: Record<string, string> = {};
  for (const s of subjectsData) {
    const rec = await prisma.subject.upsert({
      where: { siteId_slug_locale: { siteId, slug: s.slug, locale: 'en' } },
      update: { title: s.title, icon: s.icon, sortOrder: s.sortOrder, isSample: true, status: 'PUBLISHED' },
      create: { siteId, locale: 'en', title: s.title, slug: s.slug, icon: s.icon, sortOrder: s.sortOrder, isSample: true, status: 'PUBLISHED' },
    });
    subjectMap[s.slug] = rec.id;
  }

  // 4. Courses (5 sample courses)
  const coursesData = [
    {
      title: 'Full-Stack Web Development (MERN + Next.js)',
      slug: 'full-stack-mern-nextjs',
      subjectSlug: 'software-development',
      duration: '4 months',
      mode: 'classroom',
      feeFrom: 24000,
      isPopular: true,
      shortAnswer: 'Build production React, Next.js, Node.js, and PostgreSQL web apps with 4 live projects and placement prep.',
      syllabus: [
        { module: 'Module 1: Modern HTML, CSS, Tailwind & JavaScript', topics: ['ES6+', 'Async JS', 'Responsive UI'] },
        { module: 'Module 2: React & Next.js App Router', topics: ['Hooks', 'SSR/SSG', 'TypeScript'] },
        { module: 'Module 3: Node.js, Express/NestJS & PostgreSQL', topics: ['REST APIs', 'Prisma ORM', 'JWT Auth'] },
      ],
    },
    {
      title: 'Python & Django Backend Engineering',
      slug: 'python-django-backend',
      subjectSlug: 'software-development',
      duration: '3 months',
      mode: 'hybrid',
      feeFrom: 18000,
      isPopular: false,
      shortAnswer: 'Master Python programming, REST APIs with Django & FastAPI, SQL databases, and automated testing.',
      syllabus: [
        { module: 'Module 1: Core Python & OOP', topics: ['Data Structures', 'OOP', 'Decorators'] },
        { module: 'Module 2: Django & REST Framework', topics: ['ORM', 'Auth', 'Docker'] },
      ],
    },
    {
      title: 'Data Analytics & Power BI with Python',
      slug: 'data-analytics-power-bi',
      subjectSlug: 'data-ai',
      duration: '3 months',
      mode: 'classroom',
      feeFrom: 19500,
      isPopular: true,
      shortAnswer: 'Learn Excel, SQL, Python (Pandas), and interactive Power BI dashboards on real business datasets.',
      syllabus: [
        { module: 'Module 1: Advanced Excel & SQL', topics: ['Joins', 'Window Functions', 'Pivot'] },
        { module: 'Module 2: Python & Power BI', topics: ['Pandas', 'DAX', 'Dashboards'] },
      ],
    },
    {
      title: 'Applied Generative AI & LLM Engineering',
      slug: 'generative-ai-llm',
      subjectSlug: 'data-ai',
      duration: '2.5 months',
      mode: 'online',
      feeFrom: 22000,
      isPopular: false,
      shortAnswer: 'Build RAG pipelines, AI agents, and LLM-powered apps using Python, OpenAI/Gemini APIs, and vector DBs.',
      syllabus: [
        { module: 'Module 1: Prompting & Embeddings', topics: ['RAG', 'Vector Search', 'Eval'] },
      ],
    },
    {
      title: 'AWS Cloud & DevOps Bootcamp',
      slug: 'aws-cloud-devops',
      subjectSlug: 'cloud-devops',
      duration: '3 months',
      mode: 'hybrid',
      feeFrom: 25000,
      isPopular: true,
      shortAnswer: 'Hands-on Linux, Docker, Kubernetes, Terraform, CI/CD pipelines, and AWS Solutions Architect prep.',
      syllabus: [
        { module: 'Module 1: Linux, Docker & CI/CD', topics: ['GitHub Actions', 'Containers'] },
        { module: 'Module 2: AWS & Kubernetes', topics: ['EC2/ECS', 'EKS', 'Terraform'] },
      ],
    },
  ];

  const courseMap: Record<string, string> = {};
  for (let i = 0; i < coursesData.length; i++) {
    const c = coursesData[i]!;
    const rec = await prisma.course.upsert({
      where: { siteId_slug_locale: { siteId, slug: c.slug, locale: 'en' } },
      update: {
        title: c.title,
        subjectId: subjectMap[c.subjectSlug],
        duration: c.duration,
        mode: c.mode,
        feeFrom: c.feeFrom,
        isPopular: c.isPopular,
        shortAnswer: c.shortAnswer,
        syllabus: c.syllabus,
        isSample: true,
        status: 'PUBLISHED',
        sortOrder: i,
      },
      create: {
        siteId,
        locale: 'en',
        title: c.title,
        slug: c.slug,
        subjectId: subjectMap[c.subjectSlug],
        duration: c.duration,
        mode: c.mode,
        feeFrom: c.feeFrom,
        isPopular: c.isPopular,
        shortAnswer: c.shortAnswer,
        syllabus: c.syllabus,
        isSample: true,
        status: 'PUBLISHED',
        sortOrder: i,
      },
    });
    courseMap[c.slug] = rec.id;
  }

  // 5. Batches (2 upcoming sample batches)
  const existingBatches = await prisma.batch.count({ where: { siteId, isSample: true } });
  if (existingBatches === 0) {
    await prisma.batch.createMany({
      data: [
        {
          siteId,
          courseId: courseMap['full-stack-mern-nextjs']!,
          startDate: new Date(Date.now() + 5 * 86400000),
          timing: 'Mon–Fri 7:00 – 9:00 PM',
          mode: 'classroom',
          seatsTotal: 20,
          seatsLeft: 6,
          status: 'FILLING_FAST',
          isSample: true,
        },
        {
          siteId,
          courseId: courseMap['data-analytics-power-bi']!,
          startDate: new Date(Date.now() + 10 * 86400000),
          timing: 'Sat–Sun 10:00 AM – 1:00 PM',
          mode: 'hybrid',
          seatsTotal: 24,
          seatsLeft: 12,
          status: 'OPEN',
          isWeekend: true,
          isSample: true,
        },
      ],
    });
  }

  // 6. Free Workshop Event
  await prisma.centreEvent.upsert({
    where: { siteId_slug_locale: { siteId, slug: 'free-ai-fullstack-workshop', locale: 'en' } },
    update: {},
    create: {
      siteId,
      locale: 'en',
      title: 'Free Live Workshop: Build Your First AI-Powered Web App',
      slug: 'free-ai-fullstack-workshop',
      type: 'WORKSHOP',
      isFree: true,
      startAt: new Date(Date.now() + 4 * 86400000),
      mode: 'in-person',
      venue: 'CITC Ahmedabad Lab 1',
      seatsTotal: 30,
      seatsLeft: 9,
      isSample: true,
      status: 'PUBLISHED',
    },
  });

  // 7. Placement Stats (3 dated sample stats)
  const existingStats = await prisma.placementStat.count({ where: { siteId, isSample: true } });
  if (existingStats === 0) {
    await prisma.placementStat.createMany({
      data: [
        { siteId, label: 'Students Placed', value: '312', suffix: '+', asOfDate: new Date('2026-11-01'), sortOrder: 1, isSample: true },
        { siteId, label: 'Hiring Partners', value: '45', suffix: '+', asOfDate: new Date('2026-11-01'), sortOrder: 2, isSample: true },
        { siteId, label: 'Placement Support', value: '100', suffix: '%', asOfDate: new Date('2026-11-01'), sortOrder: 3, isSample: true },
      ],
    });
  }

  // 8. Student Stories (3 sample stories with consentGiven=true)
  const storiesData = [
    {
      name: 'Priya Patel',
      slug: 'priya-patel',
      companyName: 'TechNova Solutions',
      role: 'Full-Stack Developer',
      quote: 'The live Next.js and PostgreSQL capstone project helped me clear 3 technical rounds in my first interview week.',
    },
    {
      name: 'Aarav Mehta',
      slug: 'aarav-mehta',
      companyName: 'FinEdge Analytics',
      role: 'Data Analyst',
      quote: 'Moving from non-IT to Data Analytics felt effortless thanks to daily lab practice and mock interviews.',
    },
    {
      name: 'Sneha Joshi',
      slug: 'sneha-joshi',
      companyName: 'CloudScale India',
      role: 'Cloud & DevOps Engineer',
      quote: 'Hands-on AWS, Docker, and Terraform labs gave me real confidence during system design interviews.',
    },
  ];
  for (const st of storiesData) {
    await prisma.studentStory.upsert({
      where: { siteId_slug_locale: { siteId, slug: st.slug, locale: 'en' } },
      update: {},
      create: {
        siteId,
        locale: 'en',
        name: st.name,
        slug: st.slug,
        companyName: st.companyName,
        role: st.role,
        quote: st.quote,
        consentGiven: true,
        status: 'PUBLISHED',
        isSample: true,
      },
    });
  }

  // 9. Hiring Partners (5 sample partners)
  const existingPartners = await prisma.hiringPartner.count({ where: { siteId, isSample: true } });
  if (existingPartners === 0) {
    await prisma.hiringPartner.createMany({
      data: ['TechNova Solutions', 'FinEdge Analytics', 'CloudScale India', 'Apex Digital', 'DataCraft Labs'].map(
        (name, idx) => ({ siteId, name, sortOrder: idx, isSample: true }),
      ),
    });
  }

  // 10. Reviews (3 sample Google reviews)
  const existingReviews = await prisma.review.count({ where: { siteId, isSample: true } });
  if (existingReviews === 0) {
    await prisma.review.createMany({
      data: [
        {
          siteId,
          authorName: 'Rohan Desai',
          rating: 5,
          text: 'Best practical IT training in Ahmedabad. Trainers explain every concept by building real projects in class.',
          source: 'GOOGLE',
          reviewDate: new Date('2026-10-12'),
          featured: true,
          isSample: true,
        },
        {
          siteId,
          authorName: 'Kavita Shah',
          rating: 5,
          text: 'Joined the Data Analytics batch with zero coding background. Got placed within a month of completing the course.',
          source: 'GOOGLE',
          reviewDate: new Date('2026-09-25'),
          featured: true,
          isSample: true,
        },
        {
          siteId,
          authorName: 'Devansh Parmar',
          rating: 5,
          text: 'Small batch sizes and personal attention from mentors make all the difference. Highly recommended!',
          source: 'GOOGLE',
          reviewDate: new Date('2026-08-19'),
          featured: true,
          isSample: true,
        },
      ],
    });
  }

  // 11. Gallery Albums (2 sample albums)
  await prisma.galleryAlbum.upsert({
    where: { siteId_slug_locale: { siteId, slug: 'ahmedabad-computer-labs', locale: 'en' } },
    update: {},
    create: { siteId, locale: 'en', title: 'Ahmedabad Computer Labs', slug: 'ahmedabad-computer-labs', items: [], isSample: true },
  });
  await prisma.galleryAlbum.upsert({
    where: { siteId_slug_locale: { siteId, slug: 'weekend-hackathon-2026', locale: 'en' } },
    update: {},
    create: { siteId, locale: 'en', title: 'Weekend Hackathon 2026', slug: 'weekend-hackathon-2026', items: [], isSample: true },
  });

  // 12. Centre Homepage Sections & PageTemplate
  const centreHomepageSections = [
    {
      id: 'centre-hero',
      type: 'hero',
      variant: 'with-counselling-form',
      enabled: true,
      content: {
        eyebrow: 'CITC {{centre.name}} • Classroom & Live Online',
        title: 'Build a High-Growth IT Career in {{centre.city}}',
        highlightWord: '{{centre.city}}',
        subtitle: 'Practical coding, data, and cloud training with real projects, small batches, and dedicated placement support.',
        badgeText: 'Next batch starts {{centre.nextBatchDate}} • Fees from {{centre.feesFrom}}',
      },
      settings: { width: 'container', paddingTop: 'lg', paddingBottom: 'lg' },
    },
    {
      id: 'centre-glance',
      type: 'centre-at-a-glance',
      variant: 'tiles',
      enabled: true,
      content: {
        heading: 'CITC {{centre.name}} at a Glance',
        subtitle: 'Live facts from our {{centre.area}} training centre.',
      },
      settings: { width: 'container', paddingTop: 'md', paddingBottom: 'md' },
    },
    {
      id: 'centre-courses',
      type: 'courses-by-subject',
      variant: 'tabs-grid',
      enabled: true,
      content: {
        title: 'Job-Ready IT Courses in {{centre.city}}',
        subtitle: 'Choose a track tailored to your career goal.',
      },
      settings: { width: 'container', paddingTop: 'lg', paddingBottom: 'lg' },
    },
    {
      id: 'centre-book-strip',
      type: 'book-strip',
      variant: 'default',
      enabled: true,
      content: {
        text: 'Not sure which course fits your background?',
        subText: 'Book a free 1-on-1 career counselling session at CITC {{centre.name}}.',
        buttonLabel: 'Book Free Counselling',
      },
      settings: { width: 'container', paddingTop: 'sm', paddingBottom: 'sm' },
    },
    {
      id: 'centre-results',
      type: 'results',
      variant: 'stats-and-stories',
      enabled: true,
      content: {
        title: 'Student Placements & Outcomes',
        subtitle: 'Verified placement milestones and student stories.',
      },
      settings: { width: 'container', paddingTop: 'lg', paddingBottom: 'lg' },
    },
    {
      id: 'centre-reviews',
      type: 'reviews',
      variant: 'grid',
      enabled: true,
      content: {
        title: 'What Our Students Say',
      },
      settings: { width: 'container', paddingTop: 'lg', paddingBottom: 'lg' },
    },
    {
      id: 'centre-batches',
      type: 'upcoming-batches',
      variant: 'split',
      enabled: true,
      content: {
        title: 'Upcoming Batches & Free Workshop',
        subtitle: 'Reserve your seat in an upcoming classroom or hybrid batch.',
      },
      settings: { width: 'container', paddingTop: 'lg', paddingBottom: 'lg' },
    },
    {
      id: 'centre-business',
      type: 'for-business',
      variant: 'three-cards',
      enabled: true,
      content: {
        title: 'For Businesses & Hiring Teams',
        subtitle: 'Partner with CITC {{centre.name}} for corporate training, hiring, or software delivery.',
        cards: [
          { title: 'Corporate Training', description: 'Custom upskilling bootcamps for engineering teams.', href: '/corporate-training', cta: 'Explore Training' },
          { title: 'Hire Our Students', description: 'Zero-fee campus placement drives for trained freshers.', href: '/hire-our-students', cta: 'Request Profiles' },
          { title: 'Digital Services', description: 'Full-stack web, cloud, and AI software engineering.', href: '/digital-services', cta: 'View Services' },
        ],
      },
      settings: { width: 'container', paddingTop: 'lg', paddingBottom: 'lg' },
    },
    {
      id: 'centre-visit',
      type: 'visit-centre',
      variant: 'default',
      enabled: true,
      content: {
        title: 'Visit CITC {{centre.name}}',
        subtitle: 'Walk in for a free demo class and lab tour.',
      },
      settings: { width: 'container', paddingTop: 'lg', paddingBottom: 'lg' },
    },
  ];

  // Upsert Centre Homepage PageTemplate
  const existingTpl = await prisma.pageTemplate.findFirst({
    where: { siteId, name: 'Centre Homepage' },
  });
  if (!existingTpl) {
    await prisma.pageTemplate.create({
      data: {
        site: { connect: { id: siteId } },
        name: 'Centre Homepage',
        sections: centreHomepageSections,
      },
    });
  }

  // Update homepage page so it renders the Centre Homepage sections
  const homepage = await prisma.page.findFirst({
    where: { siteId, isHomepage: true, deletedAt: null },
  });
  if (homepage) {
    await prisma.page.update({
      where: { id: homepage.id },
      data: {
        template: 'centre-homepage',
        sections: centreHomepageSections,
        draft: centreHomepageSections,
        status: 'PUBLISHED',
      },
    });
  }

  // 13. Update default header menu
  await prisma.menu.upsert({
    where: { siteId_key: { siteId, key: 'header' } },
    update: {
      items: [
        { id: 'm-courses', label: 'Courses', url: '/courses' },
        { id: 'm-placements', label: 'Placements', url: '/placements' },
        { id: 'm-trainers', label: 'Trainers', url: '/trainers' },
        { id: 'm-events', label: 'Workshops', url: '/events' },
        { id: 'm-contact', label: 'Contact', url: '/contact' },
        { id: 'm-book', label: 'Book Free Counselling', url: 'action:open-counselling' },
      ],
    },
    create: {
      siteId,
      key: 'header',
      name: 'Header Navigation',
      items: [
        { id: 'm-courses', label: 'Courses', url: '/courses' },
        { id: 'm-placements', label: 'Placements', url: '/placements' },
        { id: 'm-trainers', label: 'Trainers', url: '/trainers' },
        { id: 'm-events', label: 'Workshops', url: '/events' },
        { id: 'm-contact', label: 'Contact', url: '/contact' },
        { id: 'm-book', label: 'Book Free Counselling', url: 'action:open-counselling' },
      ],
    },
  });

  console.log('✅ CITC Centre Profile & Sample Collections seeded!');
}
