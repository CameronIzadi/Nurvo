import { NavigationProp, ParamListBase, useNavigation } from '@react-navigation/native';

const resolveRootNavigation = (navigation: any) => {
  let current = navigation;
  while (current?.getParent) {
    const parent = current.getParent();
    if (!parent) break;
    current = parent;
  }
  return current;
};

export const useUpgradeNavigation = () => {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  return () => {
    const rootNavigation = resolveRootNavigation(navigation);
    const routeNames = rootNavigation?.getState?.()?.routeNames as string[] | undefined;
    if (rootNavigation?.navigate && routeNames?.includes('UpgradeToPro')) {
      rootNavigation.navigate('UpgradeToPro' as never);
      return true;
    }
    return false;
  };
};
