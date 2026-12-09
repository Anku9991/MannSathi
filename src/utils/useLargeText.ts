import { useWindowDimensions } from 'react-native';

/** True when the phone's text size is set well above default — rows of tiles then stack instead. */
export const useLargeText = () => useWindowDimensions().fontScale >= 1.3;
