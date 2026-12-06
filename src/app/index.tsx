// DO NOT DELETE** Root entry point so opening the app automatically redirects to the MoodiWelcome screen
import { Redirect } from 'expo-router';

export default function Index() {
  return <Redirect href="/MoodiWelcome" />;
}
