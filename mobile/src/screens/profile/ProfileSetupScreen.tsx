import {
  View,
  Text,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import Button  from "../../components/ui/Button";
import { useAuth } from "../../context/AuthContext";
import { profileApi } from "../../api/profile.api";

import {
  profileSchema,
  type ProfileFormData,
} from "../../schemas/profile.schema";

import { colors } from "../../theme";
import { styles } from "./profile.styles";

interface Props {
  onComplete: () => void;
}

export default function ProfileSetupScreen({
  onComplete,
}: Props) {
  const { user, authenticatedRequest } = useAuth();

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      phone: "",
      city: "",
    },
  });

  const onSubmit = async (data: ProfileFormData) => {
    try {
      await authenticatedRequest((token) =>
        profileApi.updateProfile(data, token)
      );

      onComplete();
    } catch (error) {
      Alert.alert(
        "Unable to save profile",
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
            STEP 1 OF 2
          </Text>

          <View style={styles.progress}>
            <View
              style={[
                styles.progressBar,
                styles.progressActive,
              ]}
            />

            <View style={styles.progressBar} />
          </View>

          <View style={styles.header}>
            <View style={styles.iconContainer}>
              <Ionicons
                name="person-outline"
                size={40}
                color={colors.primary}
              />
            </View>

            <Text style={styles.title}>
              Complete your profile
            </Text>

            <Text style={styles.subtitle}>
              Let's get to know you better.
              Complete your information to get started.
            </Text>
          </View>

          <View style={styles.form}>
            <View style={styles.field}>
              <Text style={styles.label}>Full name</Text>

              <TextInput
                style={[
                  styles.input,
                  styles.disabledInput,
                ]}
                value={user?.fullName ?? ""}
                editable={false}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>
                Phone number
              </Text>

              <Controller
                control={control}
                name="phone"
                render={({ field }) => (
                  <TextInput
                    style={[
                      styles.input,
                      errors.phone && styles.inputError,
                    ]}
                    placeholder="+212612345678"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="phone-pad"
                    autoComplete="tel"
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    editable={!isSubmitting}
                  />
                )}
              />

              {errors.phone && (
                <Text style={styles.error}>
                  {errors.phone.message}
                </Text>
              )}
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>City</Text>

              <Controller
                control={control}
                name="city"
                render={({ field }) => (
                  <TextInput
                    style={[
                      styles.input,
                      errors.city && styles.inputError,
                    ]}
                    placeholder="Enter your city"
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="words"
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    editable={!isSubmitting}
                  />
                )}
              />

              {errors.city && (
                <Text style={styles.error}>
                  {errors.city.message}
                </Text>
              )}
            </View>
          </View>

          <View style={styles.footer}>
            <Button
              title="Continue"
              onPress={handleSubmit(onSubmit)}
              loading={isSubmitting}
              disabled={isSubmitting}
            />

            <Text style={styles.privacy}>
              Your phone number remains private.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
