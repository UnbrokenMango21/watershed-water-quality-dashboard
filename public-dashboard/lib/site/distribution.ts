/**
 * App distribution status shown on /get-the-app. Change a channel here when its real status changes.
 * A store link appears only for status "public" with a verified URL and the date it was checked.
 */
export type ChannelStatus = "public" | "invitation" | "in-development";

export type Channel = {
  platform: "iPhone" | "Android";
  status: ChannelStatus;
  headline: string;
  detail: string;
  storeUrl?: string;
  verifiedOn?: string;
};

export const channels: readonly Channel[] = [
  {
    platform: "iPhone",
    status: "invitation",
    headline: "In testing, by invitation",
    detail: "The iPhone app is in internal testing with the field team through Apple’s TestFlight. Team members are added by the project and receive an invitation by email. It is not in the App Store.",
  },
  {
    platform: "Android",
    status: "invitation",
    headline: "In testing, by invitation",
    detail: "The Android app is in internal testing with the field team through Google Play. Team members are added by the project and install it from a Google Play testing link. It is not publicly listed on Google Play.",
  },
];
