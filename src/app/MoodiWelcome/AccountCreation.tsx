import { Alert, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import { router } from 'expo-router';

import Button from '@/components/button';
import ImageViewer from '@/components/image-viewer';
import BottomNav from '@/components/BottomNav';
// Hey Elias, I didn't want to change your code, so I left this commented out for you.
// If you uncomment the 3 lines marked below (and remove these notes), it will save the email in moodiBrain and sync it with Settings:
// import { useAppState } from '../../moodiBrain/useAppState';

const PlaceholderImage = require('@/assets/images/mascot-account.png');

export default function AccountCreation() {
  // ...and uncomment this line:
  // const { updateUserProfile } = useAppState();
  const [email, setEmail] = useState('');          // This block of code creates a state variable called email and a function called setEmail to update the value of email. The initial value of email is an empty string. This allows the app to store and manage the user's email input in the account creation form.
  const [password, setPassword] = useState('');    // This block of code creates a state variable called password and a function called setPassword to update the value of password. The initial value of password is an empty string. This allows the app to store and manage the user's password input in the account creation form.

  const handleCreateAccount = () => {
    if (!email || !password) {
      if(Platform.OS === 'web') {
        alert('Please fill in both email and password fields.');        //If user doesnt type both the password and email in the input fields and tries to
      }else {                                                           // create an account, it will display an alert message telling the user to fill in both fields
        Alert.alert('Missing Information', 'Please fill in both email and password fields.');
      }
      return;
    }
    // ...and uncomment this line to save the entered email into moodiBrain & Settings:
    // updateUserProfile({ userEmail: email });
    router.replace('/MoodiWelcome/CreatePasskey');   // If both fields are filled, it will navigate the user to the CreatePasskey screen
  }
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.contentWrapper}
      >
        <Text style={styles.subtitle}>Moodi</Text>
        <View style={styles.divider} />
        <Text style={styles.title}>Create Your Account</Text>

      <View style={styles.cardContainer}>
        <View style={styles.imageContainer}> 
          <ImageViewer imgSource={PlaceholderImage} />  
        </View>
        <View style={styles.formContainer}>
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
      <BottomNav />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#24003D',
    alignItems: 'center', // Centers the content horizontally
  },
  headerContainer: {
    width: '100%',
    paddingTop: 20,       // Adds breathing room below the top status bar
    paddingHorizontal: 24,
    alignItems: 'center', 
  },
  title: {               //styles the title text on the screen
    color: '#fff',     
    fontSize: 40,         // Increase or decrease this number to adjust text size
    fontWeight: 'bold',
  },
  subtitle: {                  //styles the subtitle text on the screen
    color: '#fff',
    fontSize: 30,
    fontWeight: 'bold',
    marginTop: 16,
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
    width: '65%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {            //styles the divider to be centered and aligned properly
    width: '50%',
    height: 2,
    backgroundColor: '#6A0DAD',
  },
});

