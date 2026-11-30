import { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PaperProvider } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';

import ScheduleToDay from './src/screens/ScheduleToDay';
import ScheduleWeekly from './src/screens/ScheduleWeekly';
import SettingsPage from './src/screens/SettingsPage';
import WelcomePage from './src/screens/WelcomePage';
import ScheduleNextDay from './src/screens/ScheduleNextDay';

import { BottomTabParamList } from './src/navigation/types';
import { COLORS, appTheme }  from './src/style/style'

import { DatabaseProvider } from './src/components/DatabaseContext';

import SelectGroup from './src/screens/SelectGroup';
import SelectTypeWeek from './src/screens/SelectTypeWeek';
import { useAppStore } from './src/services/appStore';
import InputURLTablePage from './src/screens/InputURLTablePage';
import LoadingPage from './src/screens/LoadingPage';
import Authors from './src/screens/Authors';

const Tab = createBottomTabNavigator<BottomTabParamList>();
const RootStack = createNativeStackNavigator();

function MainRoot() {
  return (
              <Tab.Navigator
          initialRouteName="ScheduleToDay"
          screenOptions={({ route }) => ({
          headerShown: false,
          tabBarActiveTintColor: COLORS.border,
          tabBarInactiveTintColor: COLORS.text_primary,
          // Без фиксированной высоты и паддингов: панель сама учитывает
          // нижний safe-area inset при кнопочной навигации Android
          tabBarStyle: { backgroundColor : COLORS.secondary},
          headerStyle: { backgroundColor: COLORS.secondary },
          headerTintColor: COLORS.secondary,
          headerTitleStyle: { fontWeight: 'bold' },

          tabBarIcon: ({ focused, color, size }) => {
            let iconName = 'alert-circle-outline';

            if (route.name === 'ScheduleToDay') {
              iconName = focused ? 'time' : 'time-outline';
            }
            else if (route.name === "ScheduleNextDay") {
              iconName = focused ? 'arrow-forward-circle' : 'arrow-forward-circle-outline'
            }
            else if (route.name === 'ScheduleWeekly') {
              iconName = focused ? 'calendar' : 'calendar-outline';
            } else if (route.name === 'SettingsPage') {
              iconName = focused ? 'settings' : 'settings-outline';
            }

            return <Ionicons name={iconName as any} size={size} color={color} />;
          },
      })}

      >
          <Tab.Screen
            name="ScheduleToDay"
            component={ScheduleToDay}
            options={{ title: 'Сегодня' }}
          />

        <Tab.Screen
          name = "ScheduleNextDay"
          component={ ScheduleNextDay }
          options={{title : 'Завтра'}}
        />

          <Tab.Screen
            name="ScheduleWeekly"
            component={ScheduleWeekly}
            options={{ title: 'Неделя' }}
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
            <NavigationContainer>
              {isFirstStart ? (
                <RootStack.Navigator screenOptions={{ headerShown: false }}>
                  <RootStack.Screen name="WelcomePage" component={WelcomePage} />
                  <RootStack.Screen name="SelectionPage" component={SelectGroup} />
                </RootStack.Navigator>
              ) : (
                <RootStack.Navigator screenOptions={{ headerShown: false }}>
                  <RootStack.Screen
                    name="MainTabs"
                    component={MainRoot}
                    options={{ gestureEnabled: false }}
                  />
                  <RootStack.Screen name="SelectTypeWeek" component={SelectTypeWeek} />
                  <RootStack.Screen name="InputURLTablePage" component={InputURLTablePage} />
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
