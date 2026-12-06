import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import  Button  from "../../components/ui/Button";
import { useAuth } from "../../context/AuthContext";
import { bloodRequestApi } from "../../api/bloodRequest.api";

import { BLOOD_GROUPS } from "../../constants/bloodGroups";
import { URGENCY_OPTIONS } from "../../constants/request.constants";

import {
  bloodRequestFormSchema,
  parseLocalDeadline,
  type BloodRequestFormData,
} from "../../schemas/bloodRequest.schema";

import type {
  BloodRequest,
  CreateBloodRequestInput,
} from "../../types/bloodRequest.types";

import { colors } from "../../theme";
import { styles } from "./request.styles"; 

interface Props {
  request?: BloodRequest;
  onClose: () => void;
  onSuccess: (request: BloodRequest) => void;
}

const pad = (value: number) =>
  String(value).padStart(2, "0");

function getDateString(date: Date) {
  return (
    `${date.getFullYear()}-` +
    `${pad(date.getMonth() + 1)}-` +
    `${pad(date.getDate())}`
  );
}

function getTimeString(date: Date) {
  return (
    `${pad(date.getHours())}:` +
    `${pad(date.getMinutes())}`
  );
}

export default function RequestFormScreen({
  request,
  onClose,
  onSuccess,
}: Props) {
  const { authenticatedRequest } = useAuth();

  const initialDeadline = request
    ? new Date(request.neededBy)
    : new Date(Date.now() + 24 * 60 * 60 * 1000);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<BloodRequestFormData>({
    resolver: zodResolver(bloodRequestFormSchema),

    defaultValues: {
      patientName: request?.patientName ?? "",
      bloodGroup: request?.bloodGroup,
      unitsNeeded: String(request?.unitsNeeded ?? 1),
      hospital: request?.hospital ?? "",
      city: request?.city ?? "",
      description: request?.description ?? "",
      urgency: request?.urgency ?? "NORMAL",
      deadlineDate: getDateString(initialDeadline),
      deadlineTime: getTimeString(initialDeadline),
    },
  });

  const onSubmit = async (
    data: BloodRequestFormData
  ) => {
    try {
      const deadline = parseLocalDeadline(
        data.deadlineDate,
        data.deadlineTime
      );

      if (!deadline || deadline.getTime() <= Date.now()) {
        Alert.alert(
          "Invalid deadline",
          "Please choose a future deadline."
        );
        return;
      }

      const input: CreateBloodRequestInput = {
        patientName: data.patientName,
        bloodGroup: data.bloodGroup,
        unitsNeeded: Number(data.unitsNeeded),
        hospital: data.hospital,
        city: data.city,
        description: data.description || null,
        urgency: data.urgency,
        neededBy: deadline.toISOString(),
      };

      const result = await authenticatedRequest(
        (token) =>
          request
            ? bloodRequestApi.update(
                request.id,
                input,
                token
              )
            : bloodRequestApi.create(input, token)
      );

      onSuccess(result);
    } catch (error) {
      Alert.alert(
        request
          ? "Unable to update request"
          : "Unable to create request",
        error instanceof Error
          ? error.message
          : "Please try again."
      );
    }
  };

  type TextField =
    | "patientName"
    | "unitsNeeded"
    | "hospital"
    | "city"
    | "description"
    | "deadlineDate"
    | "deadlineTime";

  const renderField = (
    name: TextField,
    label: string,
    placeholder: string,
    options: {
      numeric?: boolean;
      multiline?: boolean;
    } = {}
  ) => (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>

      <Controller
        control={control}
        name={name}
        render={({ field }) => (
          <TextInput
            style={[
              styles.input,
              options.multiline && styles.textarea,
              errors[name] && styles.inputError,
            ]}
            placeholder={placeholder}
            placeholderTextColor={colors.textMuted}
            keyboardType={
              options.numeric
                ? "number-pad"
                : "default"
            }
            multiline={options.multiline}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            editable={!isSubmitting}
          />
        )}
      />

      {errors[name]?.message && (
        <Text style={styles.errorText}>
          {errors[name]?.message}
        </Text>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable
          style={styles.iconButton}
          onPress={onClose}
          disabled={isSubmitting}
        >
          <Ionicons
            name="arrow-back"
            size={24}
            color={colors.primary}
          />
        </Pressable>

        <Text style={[styles.title, { flex: 1 }]}>
          {request ? "Edit request" : "New request"}
        </Text>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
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
          <Text style={styles.subtitle}>
            Provide information about the blood needed.
          </Text>

          {renderField(
            "patientName",
            "Patient name or alias",
            "Enter a name or alias"
          )}

          <Text style={styles.muted}>
            Use an alias to protect the patient's privacy.
          </Text>

          <View style={styles.field}>
            <Text style={styles.label}>
              Blood group
            </Text>

            <Controller
              control={control}
              name="bloodGroup"
              render={({ field }) => (
                <View style={styles.options}>
                  {BLOOD_GROUPS.map((group) => {
                    const selected =
                      field.value === group.value;

                    return (
                      <Pressable
                        key={group.value}
                        disabled={isSubmitting}
                        onPress={() =>
                          field.onChange(group.value)
                        }
                        style={[
                          styles.option,
                          styles.groupOption,
                          selected &&
                            styles.optionSelected,
                        ]}
                      >
                        <Text
                          style={[
                            styles.optionText,
                            selected &&
                              styles.optionTextSelected,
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
              <Text style={styles.errorText}>
                Please select a blood group.
              </Text>
            )}
          </View>

          {renderField(
            "unitsNeeded",
            "Units needed",
            "Number of units",
            { numeric: true }
          )}

          {renderField(
            "hospital",
            "Hospital",
            "Enter hospital name"
          )}

          {renderField(
            "city",
            "City",
            "Enter city"
          )}

          <View style={styles.field}>
            <Text style={styles.label}>
              Urgency level
            </Text>

            <Controller
              control={control}
              name="urgency"
              render={({ field }) => (
                <View style={styles.options}>
                  {URGENCY_OPTIONS.map((item) => {
                    const selected =
                      field.value === item.value;

                    return (
                      <Pressable
                        key={item.value}
                        disabled={isSubmitting}
                        onPress={() =>
                          field.onChange(item.value)
                        }
                        style={[
                          styles.option,
                          { flex: 1 },
                          selected && {
                            backgroundColor: item.color,
                            borderColor: item.color,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.optionText,
                            selected &&
                              styles.optionTextSelected,
                          ]}
                        >
                          {item.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            />
          </View>

          {renderField(
            "deadlineDate",
            "Donation deadline date",
            "YYYY-MM-DD"
          )}

          {renderField(
            "deadlineTime",
            "Donation deadline time",
            "HH:mm"
          )}

          <Text style={styles.muted}>
            Enter the deadline using your local time
            in 24-hour format.
          </Text>

          {renderField(
            "description",
            "Additional information (optional)",
            "Provide relevant donation instructions...",
            { multiline: true }
          )}

          <Text style={styles.muted}>
            Avoid sharing private medical records,
            personal contact details, or sensitive
            patient information.
          </Text>

          <Button
            title={
              request ? "Save changes" : "Publish request"
            }
            onPress={handleSubmit(onSubmit)}
            loading={isSubmitting}
            disabled={isSubmitting}
          />

          <Text style={styles.muted}>
            BloodLink helps coordinate donations.
            It does not replace emergency medical
            services or professional medical advice.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
