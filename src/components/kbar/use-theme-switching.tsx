import { useRegisterActions } from 'kbar';
import { useTheme } from 'next-themes';
import { useDashboardI18n } from '@/i18n/dashboard/provider';

const useThemeSwitching = () => {
  const { theme, setTheme } = useTheme();
  const { t } = useDashboardI18n();

  const toggleDarkLight = () => {
    setTheme(theme === 'light' ? 'dark' : 'light');
  };

  const themeActions = [
    {
      id: 'toggleDarkLight',
      name: t.command.toggleMode,
      shortcut: ['d', 'd'],
      section: t.command.theme,
      perform: toggleDarkLight
    },
    {
      id: 'setLightTheme',
      name: t.command.lightTheme,
      section: t.command.theme,
      perform: () => setTheme('light')
    },
    {
      id: 'setDarkTheme',
      name: t.command.darkTheme,
      section: t.command.theme,
      perform: () => setTheme('dark')
    }
  ];

  useRegisterActions(themeActions, [theme]);
};

export default useThemeSwitching;
