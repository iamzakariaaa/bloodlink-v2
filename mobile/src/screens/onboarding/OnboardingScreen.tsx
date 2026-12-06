import { useRef, useState } from "react";
import {
  Animated,
  View,
  Text,
  StyleSheet,
  Pressable,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type FlatList,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import Button from "../../components/ui/Button";
import { colors, spacing, typography } from "../../theme";
import {
  onboardingSlides,
  type OnboardingSlide,
} from "./onboarding.data";

interface OnboardingScreenProps {
  onComplete: (mode: "login" | "register") => void;
  completing?: boolean;
}

export default function OnboardingScreen({
  onComplete,
  completing = false,
}: OnboardingScreenProps) {
  const { width, height } = useWindowDimensions();

  const [currentIndex, setCurrentIndex] = useState(0);

  const scrollX = useRef(new Animated.Value(0)).current;

  const listRef = useRef<FlatList<OnboardingSlide>>(null);

  const isLastSlide =
    currentIndex === onboardingSlides.length - 1;

  const illustrationSize = Math.min(
    width * 0.78,
    height * 0.36,
    340
  );

  const handleNext = () => {
    if (isLastSlide) {
      onComplete("register");
      return;
    }

    listRef.current?.scrollToOffset({
      offset: (currentIndex + 1) * width,
      animated: true,
    });
  };

  const handleScrollEnd = (
    event: NativeSyntheticEvent<NativeScrollEvent>
  ) => {
    const offset = event.nativeEvent.contentOffset.x;

    const index = Math.round(offset / width);

    setCurrentIndex(
      Math.max(
        0,
        Math.min(index, onboardingSlides.length - 1)
      )
    );
  };

  const renderSlide = ({
    item,
    index,
  }: {
    item: OnboardingSlide;
    index: number;
  }) => {
    const inputRange = [
      (index - 1) * width,
      index * width,
      (index + 1) * width,
    ];

    const scale = scrollX.interpolate({
      inputRange,
      outputRange: [0.85, 1, 0.85],
      extrapolate: "clamp",
    });

    const opacity = scrollX.interpolate({
      inputRange,
      outputRange: [0.4, 1, 0.4],
      extrapolate: "clamp",
    });

    const translateY = scrollX.interpolate({
      inputRange,
      outputRange: [20, 0, 20],
      extrapolate: "clamp",
    });

    return (
      <View style={[styles.slide, { width }]}>
        <Animated.Image
          source={item.image}
          resizeMode="contain"
          style={[
            styles.illustration,
            {
              width: illustrationSize,
              height: illustrationSize,
              opacity,
              transform: [{ scale }, { translateY }],
            },
          ]}
        />

        <Text style={styles.title}>
          {item.title}
        </Text>

        <Text style={styles.description}>
          {item.description}
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.brand}>
          Blood
          <Text style={styles.brandAccent}>Link</Text>
        </Text>

        <Pressable
          onPress={() => onComplete("register")}
          disabled={completing}
          hitSlop={12}
          accessibilityRole="button"
          style={styles.skipButton}
        >
          <Text style={styles.skipText}>Skip</Text>
        </Pressable>
      </View>

      {/* Horizontal onboarding carousel */}
      <Animated.FlatList
        ref={listRef}
        data={onboardingSlides}
        keyExtractor={(item) => item.id}
        renderItem={renderSlide}
        horizontal
        pagingEnabled
        bounces={false}
        overScrollMode="never"
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onMomentumScrollEnd={handleScrollEnd}
        onScroll={Animated.event(
          [
            {
              nativeEvent: {
                contentOffset: { x: scrollX },
              },
            },
          ],
          { useNativeDriver: false }
        )}
        getItemLayout={(_, index) => ({
          length: width,
          offset: width * index,
          index,
        })}
        style={styles.carousel}
      />

      {/* Pagination */}
      <View style={styles.pagination}>
        {onboardingSlides.map((slide, index) => {
          const inputRange = [
            (index - 1) * width,
            index * width,
            (index + 1) * width,
          ];

          const dotWidth = scrollX.interpolate({
            inputRange,
            outputRange: [8, 26, 8],
            extrapolate: "clamp",
          });

          const backgroundColor = scrollX.interpolate({
            inputRange,
            outputRange: [
              colors.border,
              colors.primary,
              colors.border,
            ],
            extrapolate: "clamp",
          });

          return (
            <Animated.View
              key={slide.id}
              style={[
                styles.dot,
                {
                  width: dotWidth,
                  backgroundColor,
                },
              ]}
            />
          );
        })}
      </View>

      {/* Bottom actions */}
      <View style={styles.footer}>
        <Button
          title={isLastSlide ? "Get Started" : "Next"}
          onPress={handleNext}
          loading={completing}
        />

        {isLastSlide ? (
          <Button
            title="Sign In"
            variant="outline"
            disabled={completing}
            onPress={() => onComplete("login")}
          />
        ) : (
          <View style={styles.buttonPlaceholder} />
        )}

        <Text style={styles.footerText}>
          Every drop counts.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },

  brand: {
    color: colors.text,
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    letterSpacing: -0.5,
  },

  brandAccent: {
    color: colors.primary,
  },

  skipButton: {
    padding: spacing.sm,
  },

  skipText: {
    color: colors.textSecondary,
    fontSize: typography.size.sm,
    fontWeight: typography.weight.medium,
  },

  carousel: {
    flex: 1,
  },

  slide: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
  },

  illustration: {
    marginBottom: spacing.lg,
  },

  title: {
    fontSize: typography.size.xxl,
    fontWeight: typography.weight.bold,
    color: colors.text,
    textAlign: "center",
    letterSpacing: -1,
    lineHeight: 38,
  },

  description: {
    marginTop: spacing.md,
    color: colors.textSecondary,
    fontSize: typography.size.md,
    textAlign: "center",
    lineHeight: 24,
    maxWidth: 320,
  },

  pagination: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: spacing.sm,
    marginVertical: spacing.lg,
  },

  dot: {
    height: 8,
    borderRadius: 4,
  },

  footer: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },

  buttonPlaceholder: {
    height: 56,
  },

  footerText: {
    fontSize: typography.size.xs,
    color: colors.textMuted,
    textAlign: "center",
    marginTop: spacing.sm,
  },
});
