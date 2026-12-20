import { Image, Alert, Platform, ScrollView, StyleSheet, Text, TextInput, View, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import { router } from 'expo-router';
import { useAppState } from '@/moodiBrain/useAppState';
import { supabase } from '@/lib/supabase';

import Button from '@/components/button';
import ImageViewer from '@/components/image-viewer';

const PlaceholderImage = require('@/assets/images/mascot-login.png');
const BackgroundImage = require('@/assets/images/Dreamy-Lavender-Cloud-Pattern.png');

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const updateUserProfile = useAppState((state) => state.updateUserProfile);

  const handleLogin = async () => {
    if(!email || !password){
      if(Platform.OS === 'web') {
        alert('Please fill in both email and password fields.');        //If user doesnt type both the password and email in the input fields and tries to
      }else {                                                           // create an account, it will display an alert message telling the user to fill in both fields
        Alert.alert('Missing Information', 'Please fill in both email and password fields.');
      }
      return;
    }

    const{ data, error} = await supabase.auth.signInWithPassword({ email: email, password})

    if(error){
      if (Platform.OS === 'web'){
        alert(error.message)
      } else{
        Alert.alert('Login Failed', error.message)
      }
      return
    }

    let savedDisplayName = ''
    if(data.user){
      const{ data: profileData } = await supabase
        .from('profiles')
        .select('display_name')
        .eq('id', data.user.id)
        .single();
      
        if(profileData?.display_name){
          savedDisplayName = profileData.display_name;
        }
    }

    updateUserProfile({ displayName: savedDisplayName || email.split('@')[0], userEmail: email})

    router.replace('/(tabs)/PetOasis')
  }

  const handleForgotPassword = async () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const trimmedEmail = email.trim();

    if(!trimmedEmail || !emailRegex.test(trimmedEmail)){
      const msg = 'Enter a valid email address in the email box first, then tap forgot password.';
      if(Platform.OS === 'web'){
        alert(msg);
      }else{
        Alert.alert('Enter your email', msg);
      }
      return;
    }

    const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail);

    if(error){
      if(Platform.OS === 'web'){
        alert(error.message)
      }else{
        Alert.alert('Reset Failed', error.message)
      }
      return;
    }

    const successMsg = `Password reset instructions have been sent to ${trimmedEmail}.`;
    if(Platform.OS === 'web'){
      alert(successMsg);
    }else{
      Alert.alert('Check your Email', successMsg);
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
        <Text style={styles.title}>Login to Your Account</Text>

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
          <Pressable
            style={styles.forgotButton}
            hitSlop={10}
            onPress={handleForgotPassword}
          >
            <Text style={styles.forgotText}>Forgot Password?</Text>
          </Pressable>
        </View>
      </View>
        <View style={styles.footerContainer}>
          <Button
            theme="primary"
            label="Login"
            onPress={handleLogin} 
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
  forgotButton: {
    alignSelf: 'flex-end',
    marginTop: -6,
    marginBottom: 12,
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  forgotText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    textDecorationLine: 'underline',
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