import { useEffect } from 'react';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { PaperProvider } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';

import SchedulePage from './src/screens/SchedulePage';
import SettingsPage from './src/screens/SettingsPage';
import WelcomePage from './src/screens/WelcomePage';

import { BottomTabParamList } from './src/navigation/types';
import { COLORS, appTheme }  from './src/style/style'

import { DatabaseProvider } from './src/components/DatabaseContext';

import SelectGroup from './src/screens/SelectGroup';
import SelectTypeWeek from './src/screens/SelectTypeWeek';
import { useAppStore } from './src/services/appStore';
import LoadingPage from './src/screens/LoadingPage';
import Authors from './src/screens/Authors';

const Tab = createBottomTabNavigator<BottomTabParamList>();
const RootStack = createNativeStackNavigator();

const navigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: COLORS.accent,
    background: COLORS.background,
    card: COLORS.background,
    text: COLORS.text_primary,
    border: COLORS.divider,
    notification: COLORS.accent,
  },
};

function MainRoot() {
  const { bottom: bottomInset } = useSafeAreaInsets();

  return (
    <Tab.Navigator
      initialRouteName="SchedulePage"
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.accent,
        tabBarInactiveTintColor: COLORS.text_muted,
        tabBarActiveBackgroundColor: COLORS.background_card,
        tabBarInactiveBackgroundColor: COLORS.tab_bar,
        // Без фиксированной высоты: панель сама учитывает нижний
        // safe-area inset при кнопочной навигации Android
        tabBarStyle: {
          backgroundColor: COLORS.tab_bar,
          borderTopColor: COLORS.divider,
          borderTopWidth: 1,
          height: 64 + bottomInset,
          paddingTop: 6,
          paddingBottom: bottomInset + 4,
          marginHorizontal: 10,
          marginBottom: bottomInset > 0 ? 6 : 8,
          borderRadius: 22,
          overflow: 'hidden',
        },
        tabBarItemStyle: {
          borderRadius: 14,
          marginHorizontal: 8,
          marginVertical: 4,
          overflow: 'hidden',
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
        tabBarIcon: ({ focused, color, size }) => {
          let iconName = 'calendar-outline';

          if (route.name === 'SchedulePage') {
            iconName = focused ? 'calendar' : 'calendar-outline';
          } else if (route.name === 'SettingsPage') {
            iconName = focused ? 'options' : 'options-outline';
          }

          return <Ionicons name={iconName as any} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="SchedulePage"
        component={SchedulePage}
        options={{ title: 'Расписание' }}
      />
      <Tab.Screen
        name="SettingsPage"
        component={SettingsPage}
        options={{ title: 'Настройки' }}
      />
    </Tab.Navigator>
  );
}

export default function App() {
  const checkFirstStart = useAppStore((state) => state.checkFirstStart);
  const isFirstStart = useAppStore((state) => state.isFirstStart);
  const isShowLoadingPage = useAppStore((state) => state.isShowLoadingPage);

  useEffect(() => {
    checkFirstStart();
  }, [checkFirstStart]);

  return (
    <SafeAreaProvider>
      <PaperProvider theme={appTheme}>
        {isShowLoadingPage || isFirstStart === null ? (
          <LoadingPage />
        ) : (
          <DatabaseProvider>
            <NavigationContainer theme={navigationTheme}>
              {isFirstStart ? (
                <RootStack.Navigator
                  screenOptions={{
                    headerShown: false,
                    contentStyle: { backgroundColor: COLORS.background },
                  }}
                >
                  <RootStack.Screen name="WelcomePage" component={WelcomePage} />
                  <RootStack.Screen name="SelectionPage" component={SelectGroup} />
                </RootStack.Navigator>
              ) : (
                <RootStack.Navigator
                  screenOptions={{
                    headerShown: false,
                    contentStyle: { backgroundColor: COLORS.background },
                  }}
                >
                  <RootStack.Screen
                    name="MainTabs"
                    component={MainRoot}
                    options={{ gestureEnabled: false }}
                  />
                  <RootStack.Screen name="SelectTypeWeek" component={SelectTypeWeek} />
                  <RootStack.Screen name="SelectGroup" component={SelectGroup} />
                  <RootStack.Screen name="Authors" component={Authors} />
                </RootStack.Navigator>
              )}
            </NavigationContainer>
          </DatabaseProvider>
        )}
      </PaperProvider>
    </SafeAreaProvider>
  );
}
