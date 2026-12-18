export const content = {
  en: {
    nav: { studio: 'The studio', capabilities: 'What we build', nora: 'Meet Nora', contact: 'Let’s talk' },
    hero: { label: 'INDEPENDENT THINKING. CONNECTED TECHNOLOGY.', serif: 'building what', sans: 'comes next.', description: 'We turn ambitious ideas into platforms, apps and SaaS. Built with purpose. Designed around people. Ready for a world without borders.', cta: 'Explore our world', foot: 'A platform for building platforms.' },
    capabilities: [
      { number: '01', name: 'Digital platforms', description: 'Connected ecosystems that bring people, services and ideas together.', tags: 'ECOSYSTEMS / INTEGRATIONS / EXPERIENCES' },
      { number: '02', name: 'Applications', description: 'Thoughtful web and mobile experiences that make the complex feel simple.', tags: 'WEB / MOBILE / HUMAN-CENTRED DESIGN' },
      { number: '03', name: 'Software as a service', description: 'Purpose-built software, designed to evolve from a first idea into an everyday essential.', tags: 'PRODUCT STRATEGY / DEVELOPMENT / EVOLUTION' },
    ],
    nora: { label: 'THE FACE OF NEXORA', serif: 'Technology,', title: 'with a human side.', description: 'Meet Nora. Our flagship AI character, our brand’s identity and a more natural way to connect with technology.', detail: 'More than a face on a screen. Nora brings a recognisable presence to the platforms we build — turning an interface into an experience that feels approachable, connected and distinctly Nexora.', quote: '“I observe humans. I take notes. Sometimes, I share.”', cta: 'Build with Nora in mind' },
    studio: { label: 'THE NEXORA MINDSET', serif: 'Independent ideas.', title: 'Shared possibilities.', description: 'Nexora is an international development studio and a platform for creating platforms. We bring product thinking, design and technology together to build digital businesses with their own identity.', detail: 'From the first question to the next evolution, we believe the best technology has a clear purpose — and puts people at its centre.' },
    contact: { serif: 'Great things start', title: 'with a conversation.', cta: 'Start something', description: 'An idea, a question, a new possibility. We’re listening.' },
  },
} as const;

export type Locale = keyof typeof content;
export const locale: Locale = 'en';
export const copy = content[locale];
export const contactEmail = 'mail@nexora-labs.tech';