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
  loginSchema,
  type LoginFormData,
} from "../../schemas/auth.schema";

import { authStyles as styles } from "./auth.styles";

interface LoginScreenProps {
  onRegister: () => void;
}

export default function LoginScreen({
  onRegister,
}: LoginScreenProps) {

  const { login } = useAuth();

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
    mode: "onTouched",
  });

  const onSubmit = async (data: LoginFormData) => {
  try {
    await login({
      email: data.email,
      password: data.password,
    });
  } catch (error) {
    Alert.alert(
      "Login failed",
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
            <Text style={styles.title}>Welcome back</Text>

            <Text style={styles.subtitle}>
              Sign in and continue making a difference.
            </Text>
          </View>

          <View style={styles.form}>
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
                  placeholder="Enter your password"
                  password
                  autoCapitalize="none"
                  autoComplete="current-password"
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  ref={field.ref}
                  error={errors.password?.message}
                />
              )}
            />
          </View>

          <View style={styles.actions}>
            <Button
              title="Sign In"
              onPress={handleSubmit(onSubmit)}
              loading={isSubmitting}
              disabled={isSubmitting}
            />
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>
              Don't have an account?
            </Text>

            <Pressable
              onPress={onRegister}
              hitSlop={10}
              accessibilityRole="button"
            >
              <Text style={styles.link}>Sign Up</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
