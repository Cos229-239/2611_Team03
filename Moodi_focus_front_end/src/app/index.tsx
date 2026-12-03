import { router } from "expo-router";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
export default function Index() {
  return (
    <View style={styles.container}>
       <Image
              source={require('../../assets/images/Dreamy-Lavender-Cloud-Pattern.png')}
              style={styles.backgroundImage}
            />
      <Text style={styles.header}>✧Moodi✧</Text> 
      <Text style={styles.text}>Are you an Adult or a Child?</Text> 

      <Image
        source={require('../../assets/images/Moodi-mascot.png')} //image of moodi
        style={styles.image}
      />

      <Pressable
        onPress={() => router.navigate("/focus_mode_starter")} style={({pressed}) => [styles.Button1, pressed && styles.pressed]}>
        <Text style={styles.ButtonText}>I'm a Adult</Text>    
      </Pressable>

      <Pressable style={({pressed}) => [styles.Button2, pressed && styles.pressed]}>
        <Text style={styles.ButtonText}>I'm a Child</Text>
      </Pressable>
    </View>
    
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#30205D',
    alignItems: "center",
    justifyContent: "center",
  },
    backgroundImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  image: {
    width: 350,
    height: 350,
    borderRadius: 100,
    marginBottom: 20,
  },
  header: {
    color: "#D58BF3",
    fontFamily: 'Nunito_700Bold',
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 10,
    textAlign: "center",
  },
  text: {
    color: "#fff",
    fontFamily: 'Nunito_700Bold',
    fontSize: 28,
    fontWeight: "bold",
    marginBottom: 70,
    textAlign: "center",
  },
  Button1: {
    backgroundColor: '#6A0DAD',
    padding: 15,
    borderRadius: 5,
    borderWidth: 1,
    width: '60%',
    alignItems: 'center',
    borderColor: '#FFD700',
    marginTop: 20,
  },
  Button2: {
    backgroundColor: '#6A0DAD',
    padding: 15,
    borderRadius: 5,
    borderWidth: 1,
    width: '60%',
    alignItems: 'center',
    borderColor: '#FFD700',
    marginTop: 20,
    marginBottom: 30,
  },
  pressed: {
    opacity: 0.5
  },
  ButtonText: {
    color: '#fff',
    fontFamily: 'Nunito_700Bold',
    fontSize: 18,
    fontWeight: "bold",
    textAlign: 'center',
  },
});
