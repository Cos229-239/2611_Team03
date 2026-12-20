import { supabase } from '@/lib/supabase';
import { useAppState } from '@/moodiBrain/useAppState';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Image, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import Button from '@/components/button';
import ImageViewer from '@/components/image-viewer';

const PlaceholderImage = require('@/assets/images/mascot-account.png');
const BackgroundImage = require('@/assets/images/Dreamy-Lavender-Cloud-Pattern.png');

export default function AccountCreation() {
  const[displayName, setDisplayName] = useState('');  // This block of code creates a state variable called displayName and a function called setDisplayName to update the value of displayName. The initial value of displayName is an empty string. This allows the app to store and manage the user's display name input in the account creation form.
  const [email, setEmail] = useState('');          // This block of code creates a state variable called email and a function called setEmail to update the value of email. The initial value of email is an empty string. This allows the app to store and manage the user's email input in the account creation form.
  const [password, setPassword] = useState('');    // This block of code creates a state variable called password and a function called setPassword to update the value of password. The initial value of password is an empty string. This allows the app to store and manage the user's password input in the account creation form.
  const [loading, setLoading] = useState(false); 

  const updateUserProfile = useAppState((state) => state.updateUserProfile);

  const showError = (title: string, message: string) => {
    if(Platform.OS === 'web'){
      alert(message);
    } else {
      Alert.alert(title, message);
    }
  }

  const handleCreateAccount = async () => {
    if (!displayName || !email || !password) {
      if(Platform.OS === 'web') {
        alert('Please fill in both email and password fields.');        //If user doesnt type both the password and email in the input fields and tries to
      }else {                                                           // create an account, it will display an alert message telling the user to fill in both fields
        Alert.alert('Missing Information', 'Please fill in both email and password fields.');
      }
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;  // This line of code defines a regular expression pattern to validate the email format. It checks if the email contains characters before and after the "@" symbol and has a valid domain format.
    if (!emailRegex.test(email)) {                     // This line of code checks if the email entered by the user matches the defined email format using the test() method. If the email does not match the format, it will display an alert message indicating that the email is invalid.
      if(Platform.OS === 'web') {
        alert('Please enter a valid email address.');
      } else {
        Alert.alert('Invalid Email', 'Please enter a valid email address.');
      }
      return;
    }

    if (password.length < 9) {  // This line of code checks if the password entered by the user is less than 9 characters long. If it is, it will display an alert message indicating that the password must be at least 9 characters long.
      if(Platform.OS === 'web') {
        alert('Password must be at least 9 characters long.');
      } else {
        Alert.alert('Invalid Password', 'Password must be at least 9 characters long.');
      }
      return;
    }

    setLoading(true);
    try{
      const { data, error: signUpError } = await supabase.auth.signUp({ email: email, password});

      if(signUpError){
        showError('sign up failed', signUpError.message);
        return;
      }

       if (data.user) {
        const { error: profileError } = await supabase
          .from('profiles')
          .upsert(
            {
            id:data.user.id,
            display_name: displayName.trim(),
            role: 'adult',
            },
            { onConflict: 'id' }
        );

      if(profileError){
        showError('Profile Error', profileError.message);
        return;
      }

      updateUserProfile({ displayName: displayName, userEmail: email});  // This line of code calls the updateUserProfile function, passing in an object with the email and displayName values. This function is responsible for updating the user's profile with the provided email and displayName.

      await AsyncStorage.setItem('@moodi_account_created_v1', 'true')
    }

    router.replace('/MoodiWelcome/CreatePasskey');   // If both fields are filled, it will navigate the user to the CreatePasskey screen
    } catch {
      showError('Error', 'An unexpected error has occured');
    } finally{
      setLoading(false);
    }
  }
  return (
    <SafeAreaView style={styles.container}>
      <Image
        source={BackgroundImage}
        style={styles.backgroundImage}
        resizeMode="cover"
      />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.contentWrapper}
      >
        <View style={styles.topRow}>
          <Pressable
            style={styles.backButton}
            hitSlop={12}
            onPress={() => router.replace('/MoodiWelcome')}
            >
              <Text style={styles.backButtonText}>Back</Text>
            </Pressable>
        </View>
        <Text style={styles.subtitle}>✧Moodi✧</Text>
        <View style={styles.divider} />
        <Text style={styles.title}>Create Your Account</Text>

      <View style={styles.cardContainer}>
        <View style={styles.imageContainer}> 
          <ImageViewer imgSource={PlaceholderImage} />  
        </View>
        <View style={styles.formContainer}>
          <TextInput
            style={styles.input}
            placeholder="Display Name"
            value={displayName}
            onChangeText={setDisplayName}
          />
          <TextInput
            style={styles.input}
            placeholder="Email"
            value={email}
            onChangeText={setEmail}
          />
          <TextInput
            style={styles.input}
            placeholder="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />
        </View>
      </View>
        <View style={styles.footerContainer}>
          <Button
            theme="primary"
            label="Create Account"
            onPress={handleCreateAccount} 
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#24003D',
  },
  backgroundImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    backgroundColor: '#24003D',
  },
  headerContainer: {
    width: '100%',
    paddingTop: 20,       // Adds breathing room below the top status bar
    paddingHorizontal: 24,
    alignItems: 'center', 
  },
  title: {               //styles the title text on the screen
    color: '#fff',     
    fontSize: Platform.select({ web: 48, default: 32 }),         // Increase or decrease this number to adjust text size
    fontWeight: 'bold',
  },
  subtitle: {                  //styles the subtitle text on the screen
    color: '#D58BF3',
    fontSize: 30,
    fontWeight: 'bold',
    marginTop: Platform.select({ web: 16, default: 0 }),   // Adds breathing room below the subtitle text
  },
  scrollView: {
    width: '100%',
    flex: 1,
  },
  contentWrapper: {         //wraps all elemnts on the screen and styles them to be centered and aligned properly
    flexGrow: 1,
    width: '100%',
    maxWidth: Platform.select({ web: 700, default: 450 }),
    alignSelf: 'center',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Platform.select({ web:32, default: 0 }),
    paddingBottom: 24,
  },
  imageContainer: {      //styles the image container to be centered and aligned properly
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    transform: Platform.select({ web: [], default: [{ scale: .80}] }),

  },
  formContainer: {        //styles the form container to be centered and aligned properly
    width: '100%',
    paddingHorizontal: 2,
    alignItems: 'center',
  },
  input: {                  //styles the input fields to be centered and aligned properly
    backgroundColor: '#fff',
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 999,
    padding: 12,
    marginBottom: 16,
    width: '100%',
  },
  footerContainer: {         //styles the footer container to be centered and aligned properly
    flex: Platform.select({ web: undefined, default: 1 / 3 }),
    alignItems: 'center',
  },
  cardContainer: {      //styles the card container to be centered and aligned properly
    backgroundColor: '#5F2185',
    borderRadius: 16,
    paddingHorizontal: 16,
    width: '75%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {            //styles the divider to be centered and aligned properly
    width: '50%',
    height: 2,
    backgroundColor: '#6A0DAD',
    marginBottom: Platform.select({ web: 0, default: 20 }),
  },
  topRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'flex-start',
    paddingTop: 12,
    paddingHorizontal: 8,
    marginBottom: 4,
  },
  backButton: {
    backgroundColor: '#6A0DAD',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFD700',
    minHeight: 40,
  },
  backButtonText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
  }
});