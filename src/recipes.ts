// The workflow templates that come with the app, with the app's own triggers and replies. The Templates page lists them
// (more.ts) and the Workflows page lets you set them off (tryouts.ts).
export interface Recipe { kind: 'workflow'; name: string; text: string; when: string; reply: string; also?: [when: string, reply: string] }

export const RECIPES: Recipe[] = [
  { kind: 'workflow', name: 'Daily standup', text: 'Weekdays at 9:30, in the channel you choose.', when: 'Weekdays at 9:30', reply: 'Standup time! Reply in this thread: what did you do yesterday, what are you doing today, anything blocking you?' },
  { kind: 'workflow', name: 'Incident triage', text: 'A keyword opens the incident, and sev1 escalates it.', when: '!incident', reply: 'Incident logged. Post impact, start time, and owner in this thread.', also: ['!incident sev1', 'SEV1 declared. Page the on-call now and open a huddle in this channel.'] },
  { kind: 'workflow', name: 'IT help desk', text: 'Answers the common question before a person has to.', when: '!it', reply: 'Thanks, IT will pick this up. Include your device and what you tried.', also: ['!it password', 'For password resets, use the self-service portal, then reply here if it fails.'] },
  { kind: 'workflow', name: 'Celebrate wins', text: 'Gives good news a place to land.', when: '!win', reply: 'Nice work! Tell us what you shipped in this thread so the team can cheer.' },
];
