import {
  View,
  Text,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Switch,
  Alert,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import  Button  from "../../components/ui/Button";
import { useAuth } from "../../context/AuthContext";
import { profileApi } from "../../api/profile.api";
import { BLOOD_GROUPS } from "../../constants/bloodGroups";

import {
  donorSchema,
  type DonorFormData,
} from "../../schemas/profile.schema";

import { colors } from "../../theme";
import { styles } from "./profile.styles";

interface Props {
  onComplete: () => void;
  onSkip: () => void;
}

export default function DonorSetupScreen({
  onComplete,
  onSkip,
}: Props) {
  const { authenticatedRequest } = useAuth();

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<DonorFormData>({
    resolver: zodResolver(donorSchema),
    defaultValues: {
      isAvailable: false,
      lastDonationAt: "",
    },
  });

  const onSubmit = async (data: DonorFormData) => {
    try {
      await authenticatedRequest((token) =>
        profileApi.updateDonor(
          {
            bloodGroup: data.bloodGroup,
            isAvailable: data.isAvailable,
            lastDonationAt: data.lastDonationAt || null,
          },
          token
        )
      );

      onComplete();
    } catch (error) {
      Alert.alert(
        "Unable to create donor profile",
        error instanceof Error
          ? error.message
          : "Please try again"
      );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={
          Platform.OS === "ios"
            ? "padding"
            : "height"
        }
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.stepText}>
            STEP 2 OF 2
          </Text>

          <View style={styles.progress}>
            <View
              style={[
                styles.progressBar,
                styles.progressActive,
              ]}
            />

            <View
              style={[
                styles.progressBar,
                styles.progressActive,
              ]}
            />
          </View>

          <View style={styles.header}>
            <View style={styles.iconContainer}>
              <Ionicons
                name="heart-outline"
                size={42}
                color={colors.primary}
              />
            </View>

            <Text style={styles.title}>
              Become a lifesaver
            </Text>

            <Text style={styles.subtitle}>
              Join our community of blood donors
              and help people in need.
            </Text>
          </View>

          <View style={styles.form}>
            <View style={styles.field}>
              <Text style={styles.label}>
                Your blood group
              </Text>

              <Controller
                control={control}
                name="bloodGroup"
                render={({ field }) => (
                  <View style={styles.bloodGroupGrid}>
                    {BLOOD_GROUPS.map((group) => {
                      const selected =
                        field.value === group.value;

                      return (
                        <Pressable
                          key={group.value}
                          disabled={isSubmitting}
                          accessibilityRole="radio"
                          accessibilityLabel={group.label}
                          accessibilityState={{
                            selected,
                          }}
                          onPress={() =>
                            field.onChange(group.value)
                          }
                          style={[
                            styles.bloodGroupCard,
                            selected &&
                              styles.bloodGroupSelected,
                          ]}
                        >
                          <Ionicons
                            name="water"
                            size={22}
                            color={
                              selected
                                ? colors.white
                                : colors.primary
                            }
                          />

                          <Text
                            style={[
                              styles.bloodGroupText,
                              selected &&
                                styles.bloodGroupTextSelected,
                            ]}
                          >
                            {group.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              />

              {errors.bloodGroup && (
                <Text style={styles.error}>
                  Please select your blood group.
                </Text>
              )}
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>
                Last donation date (optional)
              </Text>

              <Controller
                control={control}
                name="lastDonationAt"
                render={({ field }) => (
                  <TextInput
                    style={[
                      styles.input,
                      errors.lastDonationAt &&
                        styles.inputError,
                    ]}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={colors.textMuted}
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    maxLength={10}
                    autoCapitalize="none"
                    editable={!isSubmitting}
                  />
                )}
              />

              {errors.lastDonationAt && (
                <Text style={styles.error}>
                  {errors.lastDonationAt.message}
                </Text>
              )}

              <Text style={styles.caption}>
                Leave empty if you have never donated
                or don't remember the date.
              </Text>
            </View>

            <View style={styles.availabilityCard}>
              <View style={styles.availabilityContent}>
                <Text style={styles.label}>
                  Available to donate
                </Text>

                <Text style={styles.caption}>
                  Receive donation requests when
                  donor matching becomes available.
                </Text>
              </View>

              <Controller
                control={control}
                name="isAvailable"
                render={({ field }) => (
                  <Switch
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={isSubmitting}
                    trackColor={{
                      false: colors.border,
                      true: colors.primary,
                    }}
                    thumbColor={colors.white}
                  />
                )}
              />
            </View>

            <Text style={styles.caption}>
              Availability does not confirm medical
              eligibility. Eligibility is determined
              by healthcare professionals.
            </Text>
          </View>

          <View style={styles.footer}>
            <Button
              title="Become a donor"
              onPress={handleSubmit(onSubmit)}
              loading={isSubmitting}
              disabled={isSubmitting}
            />

            <Button
              title="Maybe later"
              variant="outline"
              onPress={onSkip}
              disabled={isSubmitting}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
