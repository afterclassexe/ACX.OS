import { profile } from "./profile";
interface ContactLink {
  label: string;
  url: string;
  account: string;
}
export const contacts: readonly ContactLink[] = [
  { label: "GitHub", url: profile.github, account: profile.handle },
];
