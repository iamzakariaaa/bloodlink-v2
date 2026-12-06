import { SafeAreaView } from "react-native-safe-area-context";
import { EmptyState } from "../../components/ui/EmptyState";
import { colors } from "../../theme";

export default function MapScreen() {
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
        icon="map-outline"
        title="Nearby donors"
        description="Discover blood donors in your area when donor matching becomes available."
      />
    </SafeAreaView>
  );
}