import type { User } from "./auth.types";

export type BloodGroup =
  | "A_POSITIVE"
  | "A_NEGATIVE"
  | "B_POSITIVE"
  | "B_NEGATIVE"
  | "AB_POSITIVE"
  | "AB_NEGATIVE"
  | "O_POSITIVE"
  | "O_NEGATIVE";

export interface Profile {
  id: string;
  userId: string;
  phone: string;
  city: string;
  createdAt: string;
  updatedAt: string;
}

export interface DonorProfile {
  id: string;
  userId: string;
  bloodGroup: BloodGroup;
  isAvailable: boolean;
  lastDonationAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile extends User {
  profile: Profile | null;
  donorProfile: DonorProfile | null;
  isProfileComplete: boolean;
  isDonor: boolean;
}

export interface ProfileInput {
  phone: string;
  city: string;
}

export interface DonorProfileInput {
  bloodGroup: BloodGroup;
  isAvailable: boolean;
  lastDonationAt?: string | null;
}