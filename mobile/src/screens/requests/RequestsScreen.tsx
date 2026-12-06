import { SafeAreaView } from "react-native-safe-area-context";
import { EmptyState } from "../../components/ui/EmptyState";
import { colors } from "../../theme";

export default function RequestsScreen() {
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
        icon="water-outline"
        title="Blood requests"
        description="Browsing and creating blood requests will be available in the next feature."
      />
    </SafeAreaView>
  );
}