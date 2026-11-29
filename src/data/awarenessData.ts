import { AwarenessScenario, QuizQuestion } from '../types';

export interface EducationTopic {
  id: string;
  title: string;
  summary: string;
  keyPoints: string[];
}

export const EDUCATION_TOPICS: EducationTopic[] = [
  {
    id: 'how-cloning-works',
    title: 'How AI Voice Cloning Works',
    summary:
      'Modern neural voice models can mimic pitch, accent, and timbre from just 5 to 30 seconds of public audio lifted from voicemails, social videos, or customer calls.',
    keyPoints: [
      'Short audio clips from social media reels or greeting voicemails provide enough vocal characteristics for convincing synthesis.',
      'Real-time voice conversion tools can alter a scammer’s live voice during an active phone call, not just pre-recorded voice notes.',
      'Because high-end models sound very natural, listening with your ear alone is no longer a reliable defense.',
    ],
  },
  {
    id: 'common-impersonation',
    title: 'Common Voice Impersonation Scams',
    summary:
      'Attackers pair familiar voices with caller-ID spoofing to impersonate relatives, executives, bank fraud desks, or tech support agents.',
    keyPoints: [
      'Caller-ID spoofing makes an incoming call display a trusted family member’s or bank’s name even when routed from elsewhere.',
      'Executive or HR impersonation targets employees with urgent invoice wires or gift-card purchases.',
      'Romance and charity scams combine cloned voice notes with fabricated travel crises.',
    ],
  },
  {
    id: 'fake-emergencies',
    title: 'Fake Emergency & Grandparent Calls',
    summary:
      'A classic scam plays an emotional cry or rushed voice claiming a loved one was in a car accident, arrested, or stranded abroad and needs immediate bail or medical money.',
    keyPoints: [
      'Scammers claim their phone is broken or lost to explain why they are calling from an unfamiliar number.',
      'They demand strict secrecy ("Please don’t tell Mom or Dad yet") to stop you from checking with other relatives.',
      'Panic narrows attention—pausing for 60 seconds to call a saved number defeats nearly every emergency scam.',
    ],
  },
  {
    id: 'financial-fraud',
    title: 'Financial Fraud Through Voice Messages',
    summary:
      'Voice memos in messaging apps feel personal and casual, making victims far more likely to approve instant transfers, crypto wallets, or one-time passcodes.',
    keyPoints: [
      'Never share SMS or authenticator one-time passcodes (OTPs) over a call or voice message—no relative or bank needs them.',
      'Irreversible payment rails (crypto, wire transfers, gift cards, peer-to-peer instant pay) are strongly preferred by fraudsters.',
      'Always verify payment changes through an independent, previously saved channel before sending funds.',
    ],
  },
  {
    id: 'warning-signs',
    title: 'Warning Signs of Suspicious Requests',
    summary:
      'Behavioral manipulation is often a stronger signal than audio quality. Look for four converging red flags.',
    keyPoints: [
      'Extreme urgency: "Within the next 15 minutes or everything goes wrong."',
      'Channel lock-in: Refusing video calls or asking you not to hang up while you transfer money.',
      'Unusual payment methods: Gift cards, cryptocurrency ATMs, or wire transfers to third-party names.',
      'Secrecy requests: Asking you to keep the emergency hidden from other family members.',
    ],
  },
  {
    id: 'protecting-seniors',
    title: 'Protecting Parents & Elderly Family Members',
    summary:
      'Older adults are disproportionately targeted by virtual kidnapping and grandparent scams. Preparation works best when practiced together calmly.',
    keyPoints: [
      'Establish a simple, memorable Family SafeWord written in a private physical notebook—never stored in public profiles.',
      'Change default carrier voicemail greetings so attackers cannot harvest 15 seconds of your family member’s voice.',
      'Create a family "No-Judgment Pause" rule: anyone asked for urgent money agrees to hang up and call a second relative first.',
    ],
  },
  {
    id: 'after-suspicious-message',
    title: 'What To Do After a Suspicious Voice Message',
    summary:
      'If you receive or partially fall for a suspicious voice recording, fast containment protects both your finances and your contacts.',
    keyPoints: [
      'Do not reply in the same thread or send additional details; take screenshots and save the original audio file.',
      'Contact the impersonated person via their saved phone number to alert them their voice or account may be spoofed.',
      'If money or banking credentials were shared, call your bank’s official fraud line immediately and freeze affected accounts.',
    ],
  },
];

export const INTERACTIVE_SCENARIOS: AwarenessScenario[] = [
  {
    id: 'scen-1',
    title: 'Late-Night Stranded Car Call',
    callerClaim: 'Sounds like your younger brother Maya/Alex from an unknown number',
    channel: 'Incoming Voice Call · 11:42 PM',
    quote:
      '"Please hurry, my phone died and I borrowed someone’s phone at the tow lot. They won’t release my car unless I Zelle $650 right now, and please don’t wake Mom up."',
    choices: [
      {
        id: 'a',
        label: 'Send $300 now as a partial deposit to keep them safe',
        isSafe: false,
        feedback:
          'Risky. Partial payments still confirm you are responsive and result in irreversible loss. Never pay before independent verification.',
      },
      {
        id: 'b',
        label: 'Ask for your private Family SafeWord, hang up, and call their saved number',
        isSafe: true,
        feedback:
          'Correct. Combining your SafeWord with an independent callback to their real saved number breaks both caller-ID spoofing and urgency pressure.',
      },
      {
        id: 'c',
        label: 'Listen closely to their voice tone for 30 seconds to be sure it is them',
        isSafe: false,
        feedback:
          'Insufficient. Modern voice clones can imitate emotional distress accurately, and stress itself changes a real person’s voice.',
      },
    ],
  },
  {
    id: 'scen-2',
    title: 'Bank Fraud Desk & OTP Request',
    callerClaim: 'Automated-sounding advisor claiming suspicious activity',
    channel: 'Phone Call · Spoofed Bank Caller ID',
    quote:
      '"We blocked a $2,400 wire on your checking account. To cancel it immediately, please read back the six-digit verification code we just texted you."',
    choices: [
      {
        id: 'a',
        label: 'Read the SMS code so they can cancel the fraudulent wire',
        isSafe: false,
        feedback:
          'Dangerous. That SMS code is actually your login or password-reset OTP—sharing it hands the attacker access to your account.',
      },
      {
        id: 'b',
        label: 'Hang up and dial the phone number printed on the back of your bank card',
        isSafe: true,
        feedback:
          'Correct. Caller ID can be spoofed. Calling the number on your physical card guarantees you reach your real bank.',
      },
    ],
  },
  {
    id: 'scen-3',
    title: 'Voice Note Asking for Gift Cards',
    callerClaim: 'Sounds like your manager or parent in a meeting',
    channel: 'WhatsApp Voice Message',
    quote:
      '"Hey, I’m stuck in a loud conference room and can’t talk. Can you pick up four $100 digital gift cards and voice-message me the codes? I’ll reimburse you tonight."',
    choices: [
      {
        id: 'a',
        label: 'Call or video-chat their saved contact directly to verify before buying anything',
        isSafe: true,
        feedback:
          'Correct. Compromised messaging accounts and short cloned voice memos are common in gift-card fraud.',
      },
      {
        id: 'b',
        label: 'Reply in the same chat asking them to type their middle name',
        isSafe: false,
        feedback:
          'Unsafe. If their chat account is compromised, the attacker can read or look up basic biographical info and reply in the same thread.',
      },
    ],
  },
  {
    id: 'scen-4',
    title: 'Ambiguous Low-Risk Detector Result',
    callerClaim: 'VoiceShield reports "Low Risk" on a noisy voice memo asking for your SSN',
    channel: 'Voicemail · Uploaded to VoiceShield',
    quote:
      '"Hey, our family tax preparer needs your Social Security Number again before 4 PM—just text it over quickly."',
    choices: [
      {
        id: 'a',
        label: 'Send the SSN because VoiceShield scored the audio as Low Risk',
        isSafe: false,
        feedback:
          'Unsafe. Voice analysis is probabilistic and can miss high-end clones or real callers whose accounts were hijacked. Never base sensitive disclosures solely on an audio score.',
      },
      {
        id: 'b',
        label: 'Refuse to text sensitive IDs and verify directly with the relative by phone',
        isSafe: true,
        feedback:
          'Correct. VoiceShield supports awareness, but identity verification and safe data practices always govern your decisions.',
      },
    ],
  },
];

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    question: 'If an AI voice analyzer labels a recording as "Low Risk", what does that mean?',
    options: [
      'The voice is 100% guaranteed to be a real human.',
      'No strong synthetic indicators were flagged, though high-quality clones can still cause false negatives.',
      'You can safely send wire transfers without calling back.',
    ],
    correctIndex: 1,
    explanation:
      'Audio indicators are probabilistic, never definitive. Even a Low Risk result must be paired with independent identity verification for financial or sensitive requests.',
  },
  {
    id: 'q2',
    question: 'Why might a real person’s legitimate call trigger a "Medium" or "High" acoustic warning (false positive)?',
    options: [
      'Heavy cellular compression, Bluetooth mic distortion, or speaking while sick or stressed.',
      'Because real human voices have perfect robotic pause intervals.',
      'Only AI voices ever experience frequency roll-off on phones.',
    ],
    correctIndex: 0,
    explanation:
      'Low-bitrate cellular networks, VoIP noise suppression, and throat fatigue alter vocal harmonics and dynamic range in ways that resemble synthetic artifacts.',
  },
  {
    id: 'q3',
    question: 'How much audio do modern voice-cloning tools typically need to imitate someone’s vocal tone?',
    options: [
      'At least 10 hours of studio recording.',
      'As little as 5 to 30 seconds from a voicemail greeting or social video.',
      'They require a physical blood sample.',
    ],
    correctIndex: 1,
    explanation:
      'Few-shot voice cloning models require only a brief clean clip—making custom voicemail greetings and public videos a common source.',
  },
  {
    id: 'q4',
    question: 'What is the safest immediate action when a caller sounding like your parent demands urgent wire money?',
    options: [
      'Stay on the line while walking to the bank so you don’t hurt their feelings.',
      'Ask your Family SafeWord, hang up, and call their previously saved phone number.',
      'Call back the exact incoming number that just dialed you.',
    ],
    correctIndex: 1,
    explanation:
      'Calling back the incoming number can route right back to a spoofed attacker line. Always dial your trusted saved contact number.',
  },
  {
    id: 'q5',
    question: 'Is knowing your private Family SafeWord alone enough to verify identity in all situations?',
    options: [
      'Yes, a shared phrase guarantees 100% security forever.',
      'No—combine the SafeWord with an independent callback or separate trusted channel in case the phrase was overheard or leaked.',
      'Only if the caller sounds panicked.',
    ],
    correctIndex: 1,
    explanation:
      'A SafeWord adds strong friction against strangers, but combining it with an independent trusted channel protects against compromised chats or overheard phrases.',
  },
  {
    id: 'q6',
    question: 'Which request is an immediate red flag regardless of how authentic the voice sounds?',
    options: [
      'Asking you to read back a 6-digit SMS one-time passcode (OTP) or keep an urgent payment secret.',
      'Asking what time dinner starts on Sunday.',
      'Leaving a callback request to your saved family number.',
    ],
    correctIndex: 0,
    explanation:
      'Requests for OTPs, banking logins, urgent irreversible transfers, and secrecy are hallmark social-engineering tactics.',
  },
];
