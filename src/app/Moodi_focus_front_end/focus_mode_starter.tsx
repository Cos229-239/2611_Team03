import { router } from "expo-router";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";

export default function Index() {
  return (
    <View style={styles.container}>
       <Image
              source={require('../../../assets/images/Dreamy-Lavender-Cloud-Pattern.png')}
              style={styles.backgroundImage}
            />
      <Text style={styles.header}>✧Moodi✧</Text>
      <Text style={styles.text}>Enable Focus Mode for Your Child</Text> 

      <Image
        source={require('../../../assets/images/Moodi-Shield.webp')} //image of moodi
        style={styles.image}
      />

        <Text style={styles.expText}>
            Child’s Device{'\n'}
            Focus Mode is <Text style={styles.off}>OFF</Text> 
        </Text>

      <Pressable onPress={() => router.navigate("./focus_mode")} style={({pressed}) => [styles.Button1, pressed && styles.pressed]}>
        <Text style={styles.ButtonText}>Turn On Focus Mode</Text> 
      </Pressable>

      <View style={styles.bottomNav}>

        <Pressable
          style={styles.navItem}
          onPress={() => router.navigate("../")}
        >
          <Text style={styles.navIcon}>⌂</Text>
          <Text style={styles.navText}>Home</Text>
        </Pressable>

        <Pressable
          style={styles.navItem}
          onPress={() => router.navigate("../explore")}
        >
          <Text style={styles.navIcon}>◉</Text>
          <Text style={styles.navText}>Explore</Text>
        </Pressable>

        <Pressable
          style={styles.navItem}
          onPress={() => router.navigate("../procrastination")}
        >
          <Text style={styles.navIcon}>✓</Text>
          <Text style={styles.navText}>Moodi</Text>
        </Pressable>

        <Pressable
          style={styles.navItem}
          onPress={() => router.navigate("../procrastination/choose-task")}
        >
          <Text style={styles.navIcon}>☑</Text>
          <Text style={styles.navText}>Tasks</Text>
        </Pressable>

        <Pressable
          style={styles.navItem}
          onPress={() => router.navigate("../procrastination/progress")}
        >
          <Text style={styles.navIcon}>▥</Text>
          <Text style={styles.navText}>Progress</Text>
        </Pressable>

      </View>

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
    marginBottom: 20,
  },
  header: {
    color: "#D58BF3",
    fontFamily: 'Nunito_700Bold',
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 10,
    textAlign: 'center',
  },
  text: {
    color: "#fff",
    fontFamily: 'Nunito_700Bold',
    fontSize: 28,
    fontWeight: "bold",
    marginBottom: 70,
    textAlign: 'center',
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
    marginBottom: 55,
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
    expText: {
    color: '#26165A',
    fontFamily: 'Nunito_700Bold',
    fontSize: 18,
    fontWeight: "bold",
    textAlign: 'center',
    borderColor: '#F3E4FF',
    borderWidth: 1,
    padding: 10,
    backgroundColor: '#DFC4FB',
    borderRadius: 5,
  },
    off: {
    color: '#FF0000',
    fontFamily: 'Nunito_700Bold',
    fontSize: 18,
    fontWeight: "bold",
  },
    bottomNav: {
    position: 'absolute',
    bottom: 20,
    left: 16,
    right: 16,
    backgroundColor: '#2A093F',
    borderRadius: 24,
    paddingVertical: 12,
    paddingHorizontal: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderWidth: 1,
    borderColor: '#A64AE4',
  },

  navItem: {
    flex: 1,
    alignItems: 'center',
  },

  navIcon: {
    color: '#FFFFFF',
    fontSize: 22,
  },

  navText: {
    color: '#E3CFEA',
    fontSize: 10,
    marginTop: 3,
    textAlign: 'center',
  },
});
