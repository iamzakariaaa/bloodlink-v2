import type {
  Conversation,
  ConversationParticipant,
} from "../types/conversation.types";

export function getOtherParticipant(
  conversation: Conversation,
  currentUserId: string
): ConversationParticipant {

  const donor = conversation.donationResponse.donor;

  const requester =
    conversation.donationResponse.request.user;

  if (currentUserId === donor.id) {
    return requester;
  }

  if (currentUserId === requester.id) {
    return donor;
  }

  throw new Error("Not a participant");
}