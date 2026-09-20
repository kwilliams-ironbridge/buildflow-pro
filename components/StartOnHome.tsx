import { useEffect, useRef } from 'react';
import { useRouter, useSegments } from 'expo-router';

/**
 * Forces the first screen of a launch to be the Home tab.
 *
 * Declaring the Home trigger first and setting unstable_settings.initialRouteName
 * should be enough, and on paper it is. In practice the app kept opening on
 * Customers, so this is the belt to that suspenders: on the first render of the
 * tab layout, if the router has landed on any tab other than Home, move to Home.
 *
 * Deliberately once per app launch, tracked at module scope rather than in a
 * ref, so remounting the layout later cannot yank a user off the tab they chose.
 * It also only ever fires while the very first render is settling, so tapping
 * Customers a moment after launch is safe.
 */
let alreadyCorrected = false;

export function StartOnHome() {
  const router = useRouter();
  // Cast: useSegments() is typed as a fixed tuple from the generated route map,
  // and we only want to read positions generically.
  const segments = useSegments() as unknown as string[];
  const firstRender = useRef(true);

  useEffect(() => {
    if (!firstRender.current) return;
    firstRender.current = false;
    if (alreadyCorrected) return;
    alreadyCorrected = true;

    // segments look like ['(tabs)', '(customers)'] — the group names survive
    // here, unlike usePathname, where every tab's index route collapses to "/".
    const group = segments?.[1];
    if (segments?.[0] === '(tabs)' && group && group !== '(home)') {
      router.replace('/(tabs)/(home)');
    }
  }, [router, segments]);

  return null;
}

export default StartOnHome;
