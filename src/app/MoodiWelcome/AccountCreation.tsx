import { Alert, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import { router } from 'expo-router';

import Button from '@/components/button';
import ImageViewer from '@/components/image-viewer';

const PlaceholderImage = require('@/assets/images/mascot-account.png');

export default function AccountCreation() {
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
    router.replace('/MoodiWelcome/CreatePasskey');   // If both fields are filled, it will navigate the user to the CreatePasskey screen
  }
  return (
    <SafeAreaView style={styles.container}>{/* This block creates a SafeAreaView too keep the content of the screen within a safe */}
      <View style={styles.contentWrapper}>{/* boundary keeping it from overlapping with other elements like the satus bar or the */}
        <Text style={styles.subtitle}>Moodi</Text>{/*notch on some devices, it also display the differnt elements such as*/}
        <View style={styles.divider} />{/*text and images on the screen an the order of how they appear on*/}
        <Text style={styles.title}>Create Your Account</Text>{/* screen is based on how there ordered inside the SafeAreaView */}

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
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#30205d',
    alignItems: 'center', // Centers the content horizontally
  },
  headerContainer: {
    width: '100%',
    paddingTop: 20,       // Adds breathing room below the top status bar
    paddingHorizontal: 24,
    alignItems: 'center', 
  },
  title: {               //styles the title text on the screen
    color: '#D994F3',     
    fontSize: 48,         // Increase or decrease this number to adjust text size
    fontWeight: 'bold',
  },
  subtitle: {                  //styles the subtitle text on the screen
    color: '#D994F3',
    fontSize: 30,
    fontWeight: 'bold',
    marginTop: 16,
  },
  contentWrapper: {         //wraps all elemnts on the screen and styles them to be centered and aligned properly
    flex: Platform.select({ web: undefined, default: 1 }),
    width: '100%',
    maxWidth: Platform.select({ web: 700, default: 450 }),
    justifyContent: 'center',
    alignItems: 'center',
    gap: Platform.select({ web:32, default: 0 }),
  },
  imageContainer: {      //styles the image container to be centered and aligned properly
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,

  },
  formContainer: {        //styles the form container to be centered and aligned properly
    width: '100%',
    paddingHorizontal: 24,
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
    backgroundColor: '#6A0DAD',
    borderRadius: 16,
    paddingVertical: 24,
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
