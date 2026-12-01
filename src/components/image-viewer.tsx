import { Image, type ImageSource } from 'expo-image';
import { StyleSheet } from 'react-native';

type Props = {
  imgSource: ImageSource;   // This block of code creates an image viewer component that can be used throughout the app, it takes in 
};                         // an imgSource prop which is the source of the image to be displayed

export default function ImageViewer({ imgSource }: Props) {
  return <Image source={imgSource} style={styles.image} />;
}

const styles = StyleSheet.create({
  image: {
    width: 400,
    height: 380,
    borderRadius: 30,
  },
});
