export interface MetadataItem {
  label: string;
  value: string;
  icon: string;
}

export interface SocialLink {
  name: string;
  href: string;
  icon: string;
  handle: string;
}

export interface NavItem {
  label: string;
  href: string;
  sectionId: string;
}

export interface ExperienceRole {
  title: string;
  employmentType: string;
  period: string;
  isCurrent?: boolean;
  summary: string;
  highlights: string[];
}

export interface OrganizationLogo {
  src: string;
  alt: string;
  surface: 'dark' | 'light';
}

export interface ExperienceGroup {
  organization: string;
  location: string;
  icon: string;
  logo?: OrganizationLogo;
  roles: ExperienceRole[];
}

export interface EducationItem {
  degree: string;
  institution: string;
  period: string;
  description: string;
  focusAreas: string[];
  icon: string;
  logo?: OrganizationLogo;
}

export interface CertificateImage {
  src: string;
  alt: string;
  width: number;
  height: number;
}

export interface HighlightItem {
  id: string;
  title: string;
  issuerOrStack: string;
  year: string;
  category: string;
  icon: string;
  logo?: OrganizationLogo;
  certificateImage?: CertificateImage;
  href?: string;
  summary: string;
  details: string[];
}

export interface TechnologyItem {
  name: string;
  icon: string;
  color?: string;
  iconImage?: string;
}

export interface LanguageItem {
  code: string;
  name: string;
  proficiency: string;
  icon: string;
}

export interface ContactChannel {
  id: string;
  label: string;
  value: string;
  href: string;
  copyValue: string;
  icon: string;
  actionLabel: string;
  external?: boolean;
}

export interface PortfolioData {
  seo: {
    title: string;
    description: string;
  };
  profile: {
    name: string;
    monogram: string;
    role: string;
    bio: string;
    avatar: {
      src: string;
      alt: string;
      width: number;
      height: number;
    };
    metadata: MetadataItem[];
    cv: {
      label: string;
      href: string;
      filename: string;
    };
    directEmail: {
      href: string;
      ariaLabel: string;
    };
    socials: SocialLink[];
  };
  navigation: {
    items: NavItem[];
    cta: {
      label: string;
      href: string;
    };
  };
  hero: {
    headline: string;
    subheadline: string;
    cta: {
      label: string;
      href: string;
    };
    metrics: {
      experienceValue: string;
      experienceLabel: string;
      projectsLabel: string;
    };
    featuredTech: TechnologyItem[];
  };
  about: {
    heading: string;
    paragraphs: string[];
    keySkillsLabel: string;
    keySkills: string[];
  };
  experience: {
    heading: string;
    initialVisibleCount: number;
    groups: ExperienceGroup[];
  };
  githubActivity: {
    heading: string;
    username: string;
    profileUrl: string;
  };
  education: {
    heading: string;
    items: EducationItem[];
  };
  certifications: {
    heading: string;
    items: HighlightItem[];
  };
  skills: {
    heading: string;
    categories: string[];
    technologiesLabel: string;
    technologies: TechnologyItem[];
  };
  languages: {
    heading: string;
    items: LanguageItem[];
  };
  contact: {
    heading: string;
    subheading: string;
    channels: ContactChannel[];
    networkLabel: string;
    footerNote: string;
  };
}

export const portfolio: PortfolioData = {
  seo: {
    title: 'Andi Muh Naufal Dzaky | Full-Stack Developer',
    description:
      'Personal portfolio of Andi Muh Naufal Dzaky, Full-Stack Developer based in Makassar, Indonesia. Focused on web performance, clean system architecture, and dependable backend and cloud infrastructure.',
  },
  profile: {
    name: 'Andi Muh Naufal Dzaky',
    monogram: 'ND',
    role: 'Full-Stack Developer',
    bio: 'Building fast web applications, maintainable backend architectures, and dependable Linux cloud infrastructure from database schema to interface.',
    avatar: {
      src: '/images/picture.png',
      alt: 'Portrait photo of Andi Muh Naufal Dzaky',
      width: 864,
      height: 1099,
    },
    metadata: [
      {
        label: 'Location',
        value: 'Makassar, Indonesia',
        icon: 'tabler:map-pin',
      },
      {
        label: 'Focus',
        value: 'Full-Stack & Systems Engineer',
        icon: 'tabler:briefcase',
      },
      {
        label: 'Availability',
        value: 'Open to remote & full-time roles',
        icon: 'tabler:calendar-check',
      },
    ],
    cv: {
      label: 'Download CV',
      href: '/cv/Andi-Muh-Naufal-Dzaky-CV.pdf',
      filename: 'Andi-Muh-Naufal-Dzaky-CV.pdf',
    },
    directEmail: {
      href: 'mailto:naufaldzakyx8@gmail.com',
      ariaLabel: 'Send email to Andi Muh Naufal Dzaky',
    },
    socials: [
      {
        name: 'GitHub',
        href: 'https://github.com/Typicalsleepingboy',
        icon: 'tabler:brand-github',
        handle: '@Typicalsleepingboy',
      },
      {
        name: 'LinkedIn',
        href: 'https://www.linkedin.com/in/andimuhnaufaldzaky/',
        icon: 'tabler:brand-linkedin',
        handle: 'in/andimuhnaufaldzaky',
      },
    ],
  },
  navigation: {
    items: [
      { label: 'About', href: '#about', sectionId: 'about' },
      { label: 'Experience', href: '#experience', sectionId: 'experience' },
      { label: 'Education', href: '#education', sectionId: 'education' },
      { label: 'Skills', href: '#skills', sectionId: 'skills' },
      { label: 'Projects', href: '/projects', sectionId: 'projects' },
    ],
    cta: {
      label: 'Contact Me',
      href: '#contact',
    },
  },
  hero: {
    headline: 'Full-Stack Developer',
    subheadline:
      'Building production web applications with clean system architecture, modern backend tooling, and calm, dependable user experiences.',
    cta: {
      label: 'View Experience',
      href: '#experience',
    },
    metrics: {
      experienceValue: '4',
      experienceLabel: 'Years Experience',
      projectsLabel: 'Digital Projects',
    },
    featuredTech: [
      { name: 'Next.js', icon: 'simple-icons:nextdotjs' },
      { name: 'Nuxt', icon: 'simple-icons:nuxt' },
      { name: 'TypeScript', icon: 'simple-icons:typescript' },
      { name: 'PostgreSQL', icon: 'simple-icons:postgresql' },
    ],
  },
  about: {
    heading: 'About',
    paragraphs: [
      'I build production web and cross-platform applications with a focus on data modeling, clean API contracts, and responsive user interfaces. My daily stack connects Next.js, React, Vue.js, and Nuxt 3 on the frontend with TypeScript, Node.js, Go, PostgreSQL, Prisma, and Redis on the backend.',
      'Alongside product engineering, I operate self-hosted Ubuntu and Debian Linux infrastructure using Docker, Dokploy, Nginx reverse proxies, MinIO S3 storage, and automated Restic backups to Cloudflare R2 so production systems remain verifiable and easy to recover.',
    ],
    keySkillsLabel: 'Key skills:',
    keySkills: [
      'Next.js, React & Nuxt 3',
      'TypeScript',
      'Node.js',
      'PostgreSQL, Prisma & Redis',
      'Docker & Linux DevOps',
    ],
  },
  experience: {
    heading: 'Experience',
    initialVisibleCount: 2,
    groups: [
      {
        organization: 'Salvatore Media Indonesia',
        location: 'Makassar, South Sulawesi, Indonesia (Hybrid)',
        icon: 'tabler:building',
        logo: {
          src: '/images/salvatoremediaindonesia.jpg',
          alt: 'Salvatore Media Indonesia logo',
          surface: 'dark',
        },
        roles: [
          {
            title: 'Full-Stack Developer',
            employmentType: 'Full-Time',
            period: 'Feb 2026 - Present',
            isCurrent: true,
            summary:
              'Engineering full-stack web and mobile applications, custom enterprise platforms, and self-hosted Linux cloud infrastructure.',
            highlights: [
              'Developed and maintained high-traffic community platforms and web applications using Next.js, React, Vue.js, Nuxt 3, and Node.js alongside cross-platform mobile apps.',
              'Engineered RESTful APIs and relational data layers with TypeScript, PostgreSQL, Prisma ORM, and Redis caching.',
              'Architected a cloud-based payroll and employee management platform with automated payslip distribution, plus tailored booking systems and digitized operational workflows.',
              'Managed self-hosted Ubuntu and Debian VPS infrastructure with Docker, Docker Compose, Dokploy, MinIO S3 storage, Nginx reverse proxies, SSL termination, and automated Restic backups to Cloudflare R2 with monitoring alerts.',
            ],
          },
        ],
      },
      {
        organization: 'Sleeping.Stu',
        location: 'Bandung, West Java, Indonesia (Remote)',
        logo: {
          src: '/images/sleeping.jpg',
          alt: 'sleepingstulogo',
          surface: 'dark',
        },
        icon: 'tabler:code',
        roles: [
          {
            title: 'Software Developer',
            employmentType: 'Full-Time',
            period: 'Feb 2021 - Mar 2026',
            summary:
              'Full-stack developer delivering web applications, custom software tools, and automation services across long-term studio projects.',
            highlights: [
              'Built end-to-end web platforms and internal tooling from database design through deployment.',
              'Developed and maintained custom Discord automation bots and API integrations tailored to community and client workflows.',
            ],
          },
        ],
      },
      {
        organization: 'Telkom Corpu (Telkom Test House)',
        location: 'Bandung, West Java, Indonesia (On-site)',
        icon: 'tabler:flask',
        logo: {
          src: '/images/telkomcorpu_logo.jpg',
          alt: 'Telkom Corpu logo',
          surface: 'light',
        },
        roles: [
          {
            title: 'Internship Trainee, Fiber Access Lab',
            employmentType: 'Internship',
            period: 'Jul 2024 - Aug 2024',
            summary:
              'Trained at the Fiber Access Lab within Telkom Test House, supporting testing, validation, and quality assurance for FTTH telecommunications infrastructure.',
            highlights: [
              'Evaluated optical cables, connectors, splitters, and passive and active fiber optic components used in Fiber to the Home (FTTH) networks.',
              'Supported technical compliance verification to confirm equipment reliability across operating conditions.',
            ],
          },
        ],
      },
      {
        organization: 'Telco Hooligans',
        location: 'Bandung, West Java, Indonesia (On-site)',
        icon: 'tabler:camera',
        logo: {
          src: '/images/hoolingas.jpg',
          alt: 'Telco Hooligans logo',
          surface: 'light',
        },
        roles: [
          {
            title: 'Publication and Documentation Division',
            employmentType: 'Contract',
            period: 'Nov 2023 - Oct 2026',
            summary:
              'Planned visual concepts, graphic design assets, and event documentation materials for social media channels.',
            highlights: [
              'Produced structured Instagram visual designs and graphic assets aligned with community events and announcements.',
            ],
          },
        ],
      },
      {
        organization: 'HMTT Telco Tel-U',
        location: 'Bandung, West Java, Indonesia (On-site)',
        icon: 'tabler:users',
        logo: {
          src: '/images/hmtt_telco_tel_u_logo.jpg',
          alt: 'HMTT Telco Tel-U logo',
          surface: 'light',
        },
        roles: [
          {
            title: 'Asterisk Committee, Founding Business & Committee (FBC)',
            employmentType: 'Contract',
            period: 'Jun 2023 - Oct 2026',
            summary:
              'Collaborated on organizational funding, business initiatives, and cross-division committee execution.',
            highlights: [
              'Coordinated founding business programs and team operations supporting student association activities.',
            ],
          },
        ],
      },
      {
        organization: 'Hopefully Roleplay',
        location: 'Indonesia (Remote)',
        icon: 'tabler:palette',
        roles: [
          {
            title: 'Creative Team Lead',
            employmentType: 'Contract',
            period: 'Jan 2022 - Dec 2022',
            summary:
              'Led visual production for community social media feeds, branding assets, and motion graphics.',
            highlights: [
              'Directed Instagram feed campaigns, story designs, and custom logos for whitelisted community divisions.',
              'Handled video editing and short-form animation workflows across seasonal releases.',
            ],
          },
        ],
      },
    ],
  },
  githubActivity: {
    heading: 'GitHub Activity',
    username: 'Typicalsleepingboy',
    profileUrl: 'https://github.com/Typicalsleepingboy',
  },
  education: {
    heading: 'Education',
    items: [
      {
        degree: 'S1 Teknik Telekomunikasi, Electrical and Electronics Engineering',
        institution: 'Universitas Telkom',
        period: '2021 - 2025',
        description:
          "Bachelor's degree program in Telecommunication Engineering covering electrical and electronics fundamentals, optical and wireless access networks, computer networking, and software systems.",
        focusAreas: [
          'Telecommunication Engineering',
          'Electrical & Electronics',
          'Computer Networks',
          'Systems Engineering',
        ],
        icon: 'tabler:school',
        logo: {
          src: '/images/telkom_university_logo.jpg',
          alt: 'Universitas Telkom logo',
          surface: 'light',
        },
      },
      {
        degree: 'Network Engineering Access',
        institution: 'SMK Telkom Makassar',
        period: 'Jan 2017 - Mar 2020',
        description:
          'Vocational engineering program specializing in optical access infrastructure, enterprise routing, and last-mile telecommunications deployment.',
        focusAreas: [
          'Fiber to the Home (FTTH)',
          'Cisco Networking',
          'Network Access Engineering',
        ],
        icon: 'tabler:school',
        logo: {
          src: '/images/smktelkommaakkasar.jpg',
          alt: 'SMK Telkom Makassar logo',
          surface: 'light',
        },
      },
    ],
  },
  certifications: {
    heading: 'Certifications',
    items: [
      {
        id: 'telkom-test-house-internship',
        title: 'Fiber Access Lab Internship Certificate',
        issuerOrStack: 'Telkom Corpu, Telkom Test House (FTTH QA & Validation)',
        year: '2024',
        category: 'Certification',
        icon: 'tabler:certificate',
        logo: {
          src: '/images/telkomcorpu_logo.jpg',
          alt: 'Telkom Corpu logo',
          surface: 'light',
        },
        certificateImage: {
          src: '/images/cert-telkom-corpu.jpg',
          alt: 'Fiber Access Lab Internship Certificate from Telkom Corpu, Telkom Test House',
          width: 1080,
          height: 768,
        },
        summary:
          'Completed practical engineering internship in the Fiber Access Lab at Telkom Test House, Bandung, covering FTTH optical access validation and standards testing.',
        details: [
          'Tested passive and active optical components including fiber cables, connectors, and splitters.',
          'Documented technical validation checks aligned with last-mile telecommunications quality standards.',
        ],
      },
    ],
  },
  skills: {
    heading: 'Skills',
    categories: [
      'Backend Architecture',
      'Cloud Deployment',
      'Database Management',
      'REST & GraphQL APIs',
      'System Automation',
      'Responsive Interfaces',
      'Git & CI/CD',
      'Linux Server Administration',
      'Backup & Security Operations',
    ],
    technologiesLabel: 'Technologies & tools:',
    technologies: [
      { name: 'React', icon: 'simple-icons:react', color: '#61DAFB' },
      { name: 'Next.js', icon: 'simple-icons:nextdotjs', color: '#F4F4F5' },
      { name: 'Vue.js', icon: 'simple-icons:vuedotjs', color: '#4FC08D' },
      { name: 'Nuxt', icon: 'simple-icons:nuxt', color: '#00DC82' },
      { name: 'TypeScript', icon: 'simple-icons:typescript', color: '#3178C6' },
      { name: 'Astro', icon: 'simple-icons:astro', color: '#FF5D01' },
      { name: 'Tailwind CSS', icon: 'simple-icons:tailwindcss', color: '#38BDF8' },
      { name: 'Node.js', icon: 'simple-icons:nodedotjs', color: '#5FA04E' },
      { name: 'Flutter', icon: 'simple-icons:flutter', color: '#54C5F8' },
      { name: 'PostgreSQL', icon: 'simple-icons:postgresql', color: '#699ECA' },
      { name: 'Prisma', icon: 'simple-icons:prisma', color: '#2EB69B' },
      { name: 'MongoDB', icon: 'simple-icons:mongodb', color: '#47A248' },
      { name: 'Redis', icon: 'simple-icons:redis', iconImage: '/images/icon-redis.png' },
      { name: 'Docker', icon: 'simple-icons:docker', color: '#2496ED' },
      { name: 'Linux', icon: 'simple-icons:linux', color: '#FCC624' },
    ],
  },
  languages: {
    heading: 'Languages',
    items: [
      {
        code: 'ID',
        name: 'Indonesian',
        proficiency: 'Native',
        icon: 'flag:id-4x3',
      },
      {
        code: 'EN',
        name: 'English',
        proficiency: 'Professional working proficiency',
        icon: 'flag:gb-4x3',
      },
    ],
  },
  contact: {
    heading: "Let's Connect",
    subheading:
      'Open to full-time engineering roles, remote teams, and scoped technical collaborations.',
    channels: [
      {
        id: 'email',
        label: 'Email Me',
        value: 'hello@nightshifguy.my.id',
        href: 'mailto:naufaldzakyx8@gmail.com',
        copyValue: 'hello@nightshifguy.my.id',
        icon: 'tabler:mail',
        actionLabel: 'Send email',
      },
      {
        id: 'message',
        label: 'Call / Message Me',
        value: '+62 822-9371-4516',
        href: 'https://wa.me/6282293714516',
        copyValue: '+62 822-9371-4516',
        icon: 'tabler:brand-whatsapp',
        actionLabel: 'Open WhatsApp',
        external: true,
      },
    ],
    networkLabel: 'Join my network:',
    footerNote: 'Andi Muh Naufal Dzaky, Makassar, Indonesia. nightshifguy.my.id',
  },
};
