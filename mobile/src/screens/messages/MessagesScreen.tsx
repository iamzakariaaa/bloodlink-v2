import { SafeAreaView } from "react-native-safe-area-context";
import { EmptyState } from "../../components/ui/EmptyState";
import { colors } from "../../theme";

export default function MessagesScreen() {
  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={{
        flex: 1,
        justifyContent: "center",
        backgroundColor: colors.background,
      }}
    >
      <EmptyState
        icon="chatbubbles-outline"
        title="Messages"
        description="Your conversations with donors and recipients will appear here."
      />
    </SafeAreaView>
  );
}