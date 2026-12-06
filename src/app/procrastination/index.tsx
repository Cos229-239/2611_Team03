import React, { useRef, useState} from 'react';
import {
View,
Text,
StyleSheet,
Pressable,
ScrollView,
Alert,
Image,
} from 'react-native';
import { router } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { MOODI_THEME } from '../../theme/moodiTheme';
import BottomNav from '@/components/BottomNav';

export default function ProcrastinationScreen() {
const [steps, setSteps] = useState([
{ id: 1, label: 'Clear 3 items', complete: true },
{ id: 2, label: 'Put books away', complete: false },
{ id: 3, label: 'Throw trash out', complete: false },
]);
const [selectedCameraButton, setSelectedCameraButton] = useState<string | null>(null);
const [cameraOpen, setCameraOpen] = useState(false);
const [cameraReady, setCameraReady] = useState(false);
const [photoTarget, setPhotoTarget] = useState<'before' | 'after' | null>(null);
const [beforePhotoUri, setBeforePhotoUri] = useState<string | null>(null);
const [afterPhotoUri, setAfterPhotoUri] = useState<string | null>(null);
const cameraRef = useRef<CameraView>(null);
const [permission, requestPermission] = useCameraPermissions();

const completedCount = steps.filter((step) => step.complete).length;
const totalCount = steps.length;
const progressPercent =
totalCount === 0 ? 0 : (completedCount / totalCount) * 100;

const cameraButtons = [
'Take Before Photo',
'Take After Photo',
'Snap Photo',
'Cancel',
];

const handleCameraButtonPress = async (button: string) => {
setSelectedCameraButton(button);

if (button === 'Cancel') {
setSelectedCameraButton(null);
setCameraOpen(false);
setCameraReady(false);
setPhotoTarget(null);
return;
}

if (button === 'Take Before Photo' || button === 'Take After Photo') {
const target = button === 'Take Before Photo' ? 'before' : 'after';
setPhotoTarget(target);

if (!permission?.granted) {
try {
const result = await requestPermission();
if (!result.granted) {
Alert.alert(
'Camera permission needed',
'Allow camera access to take a progress photo.'
);
return;
}
} catch (error) {
Alert.alert(
'Camera permission error',
error instanceof Error ? error.message : 'Please try again.'
);
return;
}
}

if (!cameraOpen) {
setCameraReady(false);
}
setCameraOpen(true);
return;
}

if (!cameraOpen || photoTarget === null) {
Alert.alert(
'Choose a photo first',
'Select Take Before Photo or Take After Photo before snapping.'
);
return;
}

if (!cameraReady) {
Alert.alert('Camera is starting', 'Wait for the camera preview, then try again.');
return;
}

try {
const camera = cameraRef.current;
if (!camera) {
Alert.alert('Camera unavailable', 'Close the camera and try again.');
return;
}

const photo = await camera.takePictureAsync();
if (!photo) {
Alert.alert('Photo not captured', 'Please try taking the photo again.');
return;
}

if (photoTarget === 'before') {
setBeforePhotoUri(photo.uri);
} else {
setAfterPhotoUri(photo.uri);
}
setCameraOpen(false);
setCameraReady(false);
setPhotoTarget(null);
} catch (error) {
Alert.alert(
'Unable to take photo',
error instanceof Error ? error.message : 'Please try again.'
);
}
};

const toggleStep = (id: number) => {
setSteps((currentSteps) =>
currentSteps.map((step) =>
step.id === id
? { ...step, complete: !step.complete }
: step
)
);
};

return (
<ScrollView
contentContainerStyle={styles.page}
showsVerticalScrollIndicator={false}
>
{/* TOP HEADER */}
<View style={styles.topRow}>
<Pressable style={styles.circleButton}>
<Text style={styles.circleIcon}>☰</Text>
</Pressable>

<Text style={styles.logo}>♡ Moodi</Text>

<Pressable style={styles.circleButton}>
<Text style={styles.circleIcon}>🔔</Text>
</Pressable>
</View>

{/* HERO AREA */}
<View style={styles.hero}>
<Text style={styles.heroTitle}>Feeling Stuck?</Text>

<Text style={styles.heroSubtitle}>
Let’s break it down, one small step at a time.
</Text>

<View style={styles.heroScene}>
<Text style={styles.moodiCharacter}>😟</Text>

<View style={styles.heroSpeech}>
<Text style={styles.heroSpeechText}>
Mochi is ready to help! 💜
</Text>
</View>

<Text style={styles.mochiCharacter}>🩷</Text>
</View>
</View>

{/* CURRENT TASK */}
<Pressable
style={styles.taskCard}
onPress={() =>
router.push('/procrastination/choose-task')
}
>
<View>
<Text style={styles.smallLabel}>MY TASK</Text>

<Text style={styles.taskTitle}>
Clean My Desk
</Text>
</View>

<Text style={styles.chevron}>⌄</Text>
</Pressable>

{/* ESSAY / PROJECT MODE INFO */}
<View style={styles.modeCard}>
<Text style={styles.modeIcon}>📖</Text>

<Text style={styles.modeText}>
Homework mode: Mochi can react as you complete each real step.
</Text>
</View>

{/* PROOF OF PROGRESS */}
<View style={styles.sectionCard}>
<View style={styles.sectionHeadingRow}>
<Text style={styles.sectionIcon}>📷</Text>

<View>
<Text style={styles.sectionTitle}>
Moodi Check-In
</Text>

<Text style={styles.sectionSubtitle}>
Show your real progress to earn rewards.
</Text>
</View>
</View>

{cameraOpen && photoTarget ? (
<View style={styles.cameraPreviewContainer}>
<CameraView
ref={cameraRef}
style={styles.cameraPreview}
facing="back"
onCameraReady={() => setCameraReady(true)}
onMountError={(error) => {
setCameraOpen(false);
setCameraReady(false);
setPhotoTarget(null);
Alert.alert('Camera unavailable', error.message);
}}
/>
<Text style={styles.cameraPreviewText}>
Taking {photoTarget} photo
</Text>
</View>
) : (
<View style={styles.photoRow}>
<View style={styles.photoBox}>
<Text style={styles.photoLabel}>Before</Text>

{beforePhotoUri ? (
<Image
source={{ uri: beforePhotoUri }}
style={styles.photoPreviewImage}
resizeMode="cover"
/>
) : (
<Text style={styles.photoEmoji}>
📚📝🗑️
</Text>
)}

<Text style={styles.photoDescription}>
Cluttered
</Text>
</View>

<Text style={styles.photoArrow}>→</Text>

<View style={styles.photoBox}>
<Text style={styles.photoLabel}>After</Text>

{afterPhotoUri ? (
<Image
source={{ uri: afterPhotoUri }}
style={styles.photoPreviewImage}
resizeMode="cover"
/>
) : (
<Text style={styles.photoEmoji}>
✨📚✨
</Text>
)}

<Text style={styles.photoDescription}>
Progress
</Text>
</View>
</View>
)}

<View style={styles.cameraButtonRow}>
{cameraButtons.map((button) => {
const isSelected = selectedCameraButton === button;

return (
<Pressable
key={button}
style={[
styles.cameraButton,
isSelected && styles.cameraButtonSelected,
]}
onPress={() => handleCameraButtonPress(button)}
>
<Text style={styles.cameraButtonText}>
{isSelected ? `✓ ${button}` : button}
</Text>
</Pressable>
);
})}
</View>

</View>
{/* SMALL STEPS */}
<View style={styles.sectionCard}>
<View style={styles.sectionHeadingRow}>
<Text style={styles.sectionIcon}>☑️</Text>

<Text style={styles.sectionTitle}>
Small Steps
</Text>
</View>

{steps.map((step) => (
<Pressable
key={step.id}
style={[
styles.stepButton,
step.complete && styles.stepComplete,
]}
onPress={() => toggleStep(step.id)}
>
<Text style={styles.stepCheck}>
{step.complete ? '✅' : '○'}
</Text>

<Text style={styles.stepText}>
{step.label}
</Text>
</Pressable>
))}

<Pressable
style={styles.breakDownButton}
onPress={() =>
router.push('/procrastination/choose-task')
}
>
<Text style={styles.breakDownText}>
Break It Down →
</Text>
</Pressable>
</View>

{/* REWARD PROGRESS */}
<View style={styles.rewardCard}>
<View style={styles.rewardHeader}>
<Text style={styles.rewardTitle}>
🎁 Reward Progress
</Text>

<Text style={styles.rewardCount}>
{completedCount}/{totalCount}
</Text>
</View>

<View style={styles.rewardTrack}>
<View
style={[
styles.rewardFill,
{ width: `${progressPercent}%` },
]}
/>
</View>

<View style={styles.rewardBottom}>
<View style={styles.rewardInfo}>
<Text style={styles.rewardSmall}>
Complete 1 real step
</Text>

<Text style={styles.rewardSmall}>
= +1 reward point
</Text>
</View>

<View style={styles.snackBox}>
<Text style={styles.snackEmoji}>🫐🍓</Text>

<Text style={styles.snackLabel}>
Next Snack
</Text>

<Text style={styles.snackName}>
Berry Bites
</Text>
</View>
</View>
</View>

{/* MOTIVATION */}
<View style={styles.motivationCard}>
<Text style={styles.motivationHeart}>♡</Text>

<Text style={styles.motivationText}>
The more you actually complete in real life,
the more rewards you earn!
</Text>
</View>

{/* PHONE NAVIGATION */}
<View style={styles.bottomNav}>
<Pressable
style={styles.navItem}
onPress={() => router.push('/tasks/calendar-view')}
>
<Text style={styles.navIcon}>⌂</Text>
<Text style={styles.navText}>Home</Text>
</Pressable>

<Pressable
style={styles.navItem}
onPress={() => router.push('/procrastination')}
>
<Text style={styles.navIcon}>◉</Text>
<Text style={styles.navText}>Explore</Text>
</Pressable>

<View style={styles.activeNav}>
<Text style={styles.activeNavIcon}>✓</Text>
<Text style={styles.activeNavText}>
Procrastination
</Text>
</View>

<Pressable
style={styles.navItem}
onPress={() =>
router.push('/procrastination/choose-task')
}
>
<Text style={styles.navIcon}>☑</Text>
<Text style={styles.navText}>Choose Task</Text>
</Pressable>

<Pressable
style={styles.navItem}
onPress={() =>
router.push('/procrastination/progress')
}
>
<Text style={styles.navIcon}>▥</Text>
<Text style={styles.navText}>Progress</Text>
</Pressable>
</View>
</ScrollView>
);
}

const styles = StyleSheet.create({
page: {
flexGrow: 1,
backgroundColor: '#24003D',
paddingHorizontal: 16,
paddingTop: 18,
paddingBottom: 25,
},

topRow: {
flexDirection: 'row',
alignItems: 'center',
justifyContent: 'space-between',
marginBottom: 15,
},

circleButton: {
width: 44,
height: 44,
borderRadius: 22,
backgroundColor: '#5E168D',
borderWidth: 2,
borderColor: '#FFD700',
alignItems: 'center',
justifyContent: 'center',
},

circleIcon: {
color: '#FFFFFF',
fontSize: 20,
},

logo: {
color: '#FFFFFF',
fontSize: 27,
fontWeight: 'bold',
},

hero: {
backgroundColor: '#45106D',
borderRadius: 26,
padding: 20,
marginBottom: 14,
borderWidth: 1,
borderColor: '#A64AE4',
},

heroTitle: {
color: '#FFFFFF',
fontSize: 34,
fontWeight: 'bold',
textAlign: 'center',
},

heroSubtitle: {
color: '#F1DFFC',
textAlign: 'center',
fontSize: 16,
marginTop: 6,
},

heroScene: {
marginTop: 18,
minHeight: 125,
borderRadius: 20,
backgroundColor: '#351052',
flexDirection: 'row',
alignItems: 'center',
justifyContent: 'space-around',
paddingHorizontal: 10,
},

moodiCharacter: {
fontSize: 58,
},

mochiCharacter: {
fontSize: 54,
},

heroSpeech: {
backgroundColor: '#F8EFFF',
borderRadius: 18,
paddingVertical: 10,
paddingHorizontal: 12,
maxWidth: 145,
},

heroSpeechText: {
color: '#42145E',
fontSize: 14,
fontWeight: 'bold',
textAlign: 'center',
},

taskCard: {
backgroundColor: '#8B2FC9',
borderRadius: 22,
paddingVertical: 16,
paddingHorizontal: 18,
flexDirection: 'row',
justifyContent: 'space-between',
alignItems: 'center',
marginBottom: 12,
borderWidth: 2,
borderColor: '#FFD700',
},

smallLabel: {
color: '#E7C9F7',
fontSize: 12,
fontWeight: 'bold',
},

taskTitle: {
color: '#FFFFFF',
fontSize: 24,
fontWeight: 'bold',
marginTop: 2,
},

chevron: {
color: '#FFFFFF',
fontSize: 30,
},

modeCard: {
backgroundColor: '#58217D',
borderRadius: 18,
padding: 14,
marginBottom: 14,
flexDirection: 'row',
alignItems: 'center',
},

modeIcon: {
fontSize: 28,
marginRight: 12,
},

modeText: {
flex: 1,
color: '#F4E9FA',
fontSize: 14,
},

sectionCard: {
backgroundColor: '#5F2185',
borderRadius: 24,
padding: 16,
marginBottom: 14,
borderWidth: 1,
borderColor: '#B762E3',
},

sectionHeadingRow: {
flexDirection: 'row',
alignItems: 'center',
marginBottom: 14,
},

sectionIcon: {
fontSize: 27,
marginRight: 10,
},

sectionTitle: {
color: '#FFFFFF',
fontSize: 22,
fontWeight: 'bold',
},

sectionSubtitle: {
color: '#E8D7F2',
fontSize: 13,
marginTop: 2,
},

photoRow: {
flexDirection: 'row',
alignItems: 'center',
justifyContent: 'space-between',
},

photoBox: {
width: '43%',
minHeight: 125,
borderRadius: 18,
backgroundColor: '#F2DDFB',
alignItems: 'center',
justifyContent: 'center',
padding: 10,
},

photoPreviewImage: {
width: '100%',
height: 68,
borderRadius: 10,
marginVertical: 7,
},

photoLabel: {
backgroundColor: '#D789F4',
color: '#38114D',
fontWeight: 'bold',
paddingHorizontal: 13,
paddingVertical: 3,
borderRadius: 12,
marginBottom: 7,
},

photoEmoji: {
fontSize: 31,
marginVertical: 7,
},

photoDescription: {
color: '#4E2162',
fontSize: 13,
fontWeight: '600',
},

photoArrow: {
color: '#FFFFFF',
fontSize: 31,
fontWeight: 'bold',
},

cameraPreviewContainer: {
width: '100%',
height: 240,
marginTop: 4,
marginBottom: 10,
},

cameraPreview: {
flex: 1,
borderRadius: 18,
overflow: 'hidden',
},

cameraPreviewText: {
color: '#FFFFFF',
fontSize: 14,
fontWeight: 'bold',
textAlign: 'center',
marginTop: 8,
},

cameraButtonRow: {
flexDirection: 'row',
flexWrap: 'wrap',
justifyContent: 'space-between',
marginTop: 14,
},

cameraButton: {
width: '48%',
backgroundColor: '#D8B4FE',
borderColor: '#FFD700',
borderWidth: 2,
borderRadius: 16,
paddingVertical: 12,
paddingHorizontal: 8,
marginBottom: 8,
alignItems: 'center',
justifyContent: 'center',
},

cameraButtonSelected: {
backgroundColor: '#FFD700',
},

cameraButtonText: {
color: '#321143',
fontSize: 14,
fontWeight: 'bold',
textAlign: 'center',
},

stepButton: {
backgroundColor: '#E8C7F6',
borderRadius: 17,
paddingVertical: 14,
paddingHorizontal: 14,
marginBottom: 10,
flexDirection: 'row',
alignItems: 'center',
borderWidth: 2,
borderColor: '#FFD700',
},

stepComplete: {
backgroundColor: '#B9F29B',
},

stepCheck: {
fontSize: 22,
marginRight: 12,
},

stepText: {
color: '#321143',
fontSize: 16,
fontWeight: '600',
},

breakDownButton: {
backgroundColor: '#7B2CBF',
borderRadius: 17,
paddingVertical: 13,
alignItems: 'center',
marginTop: 4,
borderWidth: 2,
borderColor: '#FFD700',
},

breakDownText: {
color: '#FFFFFF',
fontSize: 17,
fontWeight: 'bold',
},

rewardCard: {
backgroundColor: '#531778',
borderRadius: 24,
padding: 17,
marginBottom: 14,
borderWidth: 1,
borderColor: '#A756D4',
},

rewardHeader: {
flexDirection: 'row',
justifyContent: 'space-between',
alignItems: 'center',
},

rewardTitle: {
color: '#FFFFFF',
fontSize: 20,
fontWeight: 'bold',
},

rewardCount: {
color: '#FFFFFF',
fontSize: 21,
fontWeight: 'bold',
},

rewardTrack: {
height: 18,
borderRadius: 12,
backgroundColor: '#D8B8E7',
marginTop: 13,
overflow: 'hidden',
},

rewardFill: {
height: '100%',
backgroundColor: '#FFD33D',
borderRadius: 12,
},

rewardBottom: {
flexDirection: 'row',
justifyContent: 'space-between',
marginTop: 14,
alignItems: 'center',
},

rewardInfo: {
flex: 1,
},

rewardSmall: {
color: '#EBDDF1',
fontSize: 13,
},

snackBox: {
alignItems: 'center',
marginLeft: 12,
},

snackEmoji: {
fontSize: 31,
},

snackLabel: {
color: '#E4CEE9',
fontSize: 11,
},

snackName: {
color: '#FFFFFF',
fontSize: 14,
fontWeight: 'bold',
},

motivationCard: {
backgroundColor: '#F8E3F4',
borderRadius: 22,
padding: 16,
flexDirection: 'row',
alignItems: 'center',
marginBottom: 18,
},

motivationHeart: {
color: '#A42FC7',
fontSize: 35,
marginRight: 12,
},

motivationText: {
flex: 1,
color: '#54146B',
fontSize: 15,
fontWeight: 'bold',
textAlign: 'center',
},

bottomNav: {
backgroundColor: '#2A093F',
borderRadius: 24,
paddingVertical: 12,
paddingHorizontal: 6,
flexDirection: 'row',
alignItems: 'center',
justifyContent: 'space-around',
},

navItem: {
flex: 1,
alignItems: 'center',
borderWidth: 2,
borderColor: '#FFD700',
borderRadius: 15,
paddingVertical: 6,
marginHorizontal: 1,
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

activeNav: {
flex: 1.35,
backgroundColor: '#A935DD',
borderRadius: 20,
borderWidth: 2,
borderColor: '#FFD700',
paddingVertical: 9,
alignItems: 'center',
},

activeNavIcon: {
color: '#FFFFFF',
fontSize: 20,
fontWeight: 'bold',
},

activeNavText: {
color: '#FFFFFF',
fontSize: 10,
fontWeight: 'bold',
marginTop: 2,
textAlign: 'center',
},
});