import type { ImageSourcePropType } from "react-native";

export interface OnboardingSlide {
  id: string;
  title: string;
  description: string;
  image: ImageSourcePropType;
}

export const onboardingSlides: OnboardingSlide[] = [
  {
    id: "find-donors",
    title: "Find nearby\ndonors",
    description:
      "Discover potential blood donors and donation requests around you.",
    image: require("../../../assets/find-donors.png"),
  },
  {
    id: "save-lives",
    title: "Save lives\nfaster",
    description:
      "Respond to blood requests quickly and help people get the support they need.",
    image: require("../../../assets/save-lives.png"),
  },
  {
    id: "stay-connected",
    title: "Stay\nconnected",
    description:
      "Chat, get updates, and be part of a caring community that saves lives together.",
    image: require("../../../assets/stay-connected.png"),
  },
];
