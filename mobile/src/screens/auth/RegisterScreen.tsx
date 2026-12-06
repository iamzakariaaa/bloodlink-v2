import {
  View,
  Text,
  Image,
  ScrollView,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";

import { useAuth } from "../../context/AuthContext";
import { SafeAreaView } from "react-native-safe-area-context";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";

import {
  registerSchema,
  type RegisterFormData,
} from "../../schemas/auth.schema";

import { authStyles as styles } from "./auth.styles";

interface RegisterScreenProps {
  onLogin: () => void;
}

export default function RegisterScreen({
  onLogin,
}: RegisterScreenProps) {

  const { register } = useAuth();

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
    mode: "onTouched",
  });

  const onSubmit = async (data: RegisterFormData) => {
  try {
    await register({
      fullName: data.fullName,
      email: data.email,
      password: data.password,
    });
  } catch (error) {
    Alert.alert(
      "Registration failed",
      error instanceof Error
        ? error.message
        : "Something went wrong"
    );
  }
};

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.brand}>
            <Image
              source={require("../../../assets/logo-icon.png")}
              style={styles.logo}
              resizeMode="contain"
              accessibilityLabel="BloodLink logo"
            />

            <Text style={styles.brandName}>
              Blood<Text style={styles.accent}>Link</Text>
            </Text>
          </View>

          <View style={styles.header}>
            <Text style={styles.title}>Create account</Text>

            <Text style={styles.subtitle}>
              Join a community that cares. Every drop counts.
            </Text>
          </View>

          <View style={styles.form}>
            <Controller
              control={control}
              name="fullName"
              render={({ field }) => (
                <Input
                  label="Full name"
                  icon="person-outline"
                  placeholder="Enter your full name"
                  autoCapitalize="words"
                  autoComplete="name"
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  ref={field.ref}
                  error={errors.fullName?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="email"
              render={({ field }) => (
                <Input
                  label="Email address"
                  icon="mail-outline"
                  placeholder="you@example.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  ref={field.ref}
                  error={errors.email?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="password"
              render={({ field }) => (
                <Input
                  label="Password"
                  icon="lock-closed-outline"
                  placeholder="At least 15 characters"
                  password
                  autoCapitalize="none"
                  autoComplete="new-password"
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  ref={field.ref}
                  error={errors.password?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="confirmPassword"
              render={({ field }) => (
                <Input
                  label="Confirm password"
                  icon="shield-checkmark-outline"
                  placeholder="Repeat your password"
                  password
                  autoCapitalize="none"
                  autoComplete="new-password"
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  ref={field.ref}
                  error={errors.confirmPassword?.message}
                />
              )}
            />
          </View>

          <View style={styles.actions}>
            <Button
              title="Create Account"
              onPress={handleSubmit(onSubmit)}
              loading={isSubmitting}
              disabled={isSubmitting}
            />
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>
              Already have an account?
            </Text>

            <Pressable
              onPress={onLogin}
              hitSlop={10}
              accessibilityRole="button"
            >
              <Text style={styles.link}>Sign In</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
