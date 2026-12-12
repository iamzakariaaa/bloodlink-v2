import type { ComponentProps } from "react";

import {
  NavigationContainer,
  DefaultTheme,
} from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  createBottomTabNavigator,
} from "@react-navigation/bottom-tabs";

import { Ionicons } from "@expo/vector-icons";

import HomeScreen from "../screens/home/HomeScreen";
import RequestsScreen from "../screens/requests/RequestsScreen";
import MapScreen from "../screens/map/MapScreen";
import MessagesScreen from "../screens/messages/MessagesScreen";
import ProfileScreen from "../screens/profile/ProfileScreen"; 
import type {
  MainTabParamList,
} from "./navigation.types";

import {
  MessagingProvider,
  useMessaging,
} from "../context/MessagingContext";

import { colors } from "../theme";

const Tab =
  createBottomTabNavigator<MainTabParamList>();

type IconName =
  ComponentProps<typeof Ionicons>["name"];

const tabIcons: Record<
  keyof MainTabParamList,
  { active: IconName; inactive: IconName }
> = {
  Home: {
    active: "home",
    inactive: "home-outline",
  },
  Requests: {
    active: "water",
    inactive: "water-outline",
  },
  Map: {
    active: "map",
    inactive: "map-outline",
  },
  Messages: {
    active: "chatbubble",
    inactive: "chatbubble-outline",
  },
  Profile: {
    active: "person",
    inactive: "person-outline",
  },
};

const navigationTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.primary,
    background: colors.background,
    card: colors.background,
    text: colors.text,
    border: colors.border,
  },
};

function MainTabs() {
  const { unreadCount } = useMessaging();
  const insets = useSafeAreaInsets();
  return (
    <NavigationContainer theme={navigationTheme}>
      <Tab.Navigator
        initialRouteName="Home"
        screenOptions={({ route }) => ({
          headerShown: false,

          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textMuted,

          tabBarHideOnKeyboard: true,

          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: "500",
            marginTop: 2,
            },

          tabBarStyle: {
            backgroundColor: colors.background,
            borderTopColor: colors.border,
            borderTopWidth: 1,
            height: 60 + insets.bottom,
            paddingTop: 8,
            paddingBottom: insets.bottom + 8,
            elevation: 0,
            },

          tabBarIcon: ({
            focused,
            color,
            size,
          }) => {
            const icons = tabIcons[route.name];

            return (
              <Ionicons
                name={
                  focused
                    ? icons.active
                    : icons.inactive
                }
                size={size}
                color={color}
              />
            );
          },
        })}
      >
        <Tab.Screen
          name="Home"
          component={HomeScreen}
        />

        <Tab.Screen
          name="Requests"
          component={RequestsScreen}
        />

        <Tab.Screen
          name="Map"
          component={MapScreen}
        />

        <Tab.Screen
          name="Messages"
          component={MessagesScreen}
          options={{
            tabBarBadge:
              unreadCount > 0
                ? unreadCount > 99
                  ? "99+"
                  : unreadCount
                : undefined,

            tabBarBadgeStyle: {
              backgroundColor: "#DC2626",
              color: "#FFFFFF",
            },
          }}
        />

        <Tab.Screen
          name="Profile"
          component={ProfileScreen}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

export default function MainNavigator() {
  return (
    <MessagingProvider>
      <MainTabs />
    </MessagingProvider>
  );
}