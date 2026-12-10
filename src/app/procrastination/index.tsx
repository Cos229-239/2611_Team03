import React, { useState, useRef as useCameraRef } from 'react';
import {
    Image as ProgressPhoto,
    View,
    Text,
    StyleSheet,
    Pressable,
    ScrollView,
    Alert,
} from 'react-native';
import { router } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useAppState } from '../../moodiBrain/useAppState';
import { compressPhotoUri, pickWebPhotoFile } from '../../moodiBrain/compressPhoto';

export default function ProcrastinationScreen() {
const { progressPhotos, saveProgressPhoto, activeBreakDownTask, breakDownSteps, toggleBreakDownStep } = useAppState();
const completedCount = breakDownSteps.filter((step) => step.complete).length;
const beforePhotos = breakDownSteps.filter((step) => Boolean(step.photoUri)); 

const cameraRef = useCameraRef<CameraView>(null);
const [permission, requestPermission] = useCameraPermissions();
const [photoSlot, setPhotoSlot] = useState<'before' | 'after'| null>(null);
const photos = progressPhotos;
const [cameraReady, setCameraReady] = useState(false);
const [photoMessage, setPhotoMessage] = useState('');

const openProgressCamera = async (slot: 'before' | 'after') => {
    setPhotoMessage('');

    try {
        const access = permission?.granted ? permission : await requestPermission();

        if (!access?.granted) {
            setPhotoMessage('Allow camera access to take a progress photo.');
            return;
        }

        setCameraReady(true);
        setPhotoSlot(slot);
    }   catch {
        setPhotoMessage('Camera access is unavailable. Try opening Moodi in Edge.');
    }
};

const takeProgressPhoto = async () => {
    if (!photoSlot || !cameraReady || !cameraRef.current) return;

    setCameraReady(false);

    try {
        const picture = await cameraRef.current.takePictureAsync({ quality: 0.45, base64: true });
        const photoUri = picture?.uri || (picture?.base64 ? `data:image/jpeg;base64,${picture.base64}` : '');
        if (!photoUri) throw new Error('No photo captured');
        const compactUri = await compressPhotoUri(photoUri);
        saveProgressPhoto(photoSlot, compactUri);
        setPhotoSlot(null);
        setPhotoMessage('');
    } catch {
        setPhotoMessage('Could not take photo. Try again.');
        setCameraReady(true);
    }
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

<Text style={styles.taskTitle}>{activeBreakDownTask}</Text>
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

<View style={styles.photoRow}>
<View style={styles.photoBox}>
<Text style={styles.photoLabel}>Before</Text>

<Text style={styles.photoEmoji}>
📚📝🗑️
</Text>

<Text style={styles.photoDescription}>
Cluttered
</Text>
</View>

<Text style={styles.photoArrow}>→</Text>

<View style={styles.photoBox}>
<Text style={styles.photoLabel}>After</Text>

<Text style={styles.photoEmoji}>
✨📚✨
</Text>

<Text style={styles.photoDescription}>
Progress
</Text>
</View>
</View>

<Text style={styles.scanNote}>Before (Break It Down) &amp; After (Proof)</Text>

<View style={{ flexDirection: 'row', gap: 12 }}>
<View style={{ flex: 1 }}>
<Text style={styles.scanNote}>
Before ({beforePhotos.length}/{breakDownSteps.length} Break It Down)
</Text>

{beforePhotos.length > 0 ? (
<ProgressPhoto
source={{ uri: beforePhotos[0].photoUri }}
accessibilityLabel="Before Break It Down photo"
style={{ width: '100%', height: 140, borderRadius: 12 }}
/>
) : null}

<Pressable
style={styles.scanButton}
onPress={() => router.push('/procrastination/progress')}
>
<Text style={styles.scanButtonText}>
{beforePhotos.length > 0 ? 'Edit Break It Down' : 'Break It Down First'}
</Text>
</Pressable>
</View>

<View style={{ flex: 1 }}>
<Text style={styles.scanNote}>
After � Parent Proof
</Text>

{photos.after ? (
<ProgressPhoto
source={{ uri: photos.after }}
accessibilityLabel="After proof photo"
style={{ width: '100%', height: 140, borderRadius: 12 }}
/>
) : null}

<Pressable
style={styles.scanButton}
disabled={photoSlot !== null}
onPress={() => openProgressCamera('after')}
>
<Text style={styles.scanButtonText}>
{photos.after ? 'Retake Proof Photo' : 'Take Proof Photo'}
</Text>
</Pressable>
</View>
</View>

{photoSlot ? (
<View>
<CameraView
ref={cameraRef}
style={{ width: '100%', height: 260 }}
onCameraReady={() => setCameraReady(true)}
onMountError={() => setPhotoMessage('Could not open the camera. Check camera permissions.')}
/>

<Pressable
style={styles.scanButton}
disabled={!cameraReady}
onPress={takeProgressPhoto}
>
<Text style={styles.scanButtonText}>Snap Photo</Text>
</Pressable>

<Pressable
style={styles.scanButton}
onPress={async () => {
  if (!photoSlot) return;
  const uploaded = await pickWebPhotoFile();
  if (uploaded) {
    saveProgressPhoto(photoSlot, uploaded);
    setPhotoSlot(null);
    setPhotoMessage('');
  }
}}
>
<Text style={styles.scanButtonText}>Upload Photo</Text>
</Pressable>

<Pressable
style={styles.scanButton}
onPress={() => {
setPhotoSlot(null);
setPhotoMessage('');
}}
>
<Text style={styles.scanButtonText}>Cancel</Text>
</Pressable>
</View>
) : null}

{photoMessage ? <Text style={styles.scanNote}>{photoMessage}</Text> : null}
</View>
{/* SMALL STEPS */}
<View style={styles.sectionCard}>
<View style={styles.sectionHeadingRow}>
<Text style={styles.sectionIcon}>☑️</Text>

<Text style={styles.sectionTitle}>
Small Steps
</Text>
</View>

{breakDownSteps.map((step) => (
<Pressable
key={step.id}
style={[
styles.stepButton,
step.complete && styles.stepComplete,
]}
onPress={() => toggleBreakDownStep(step.id)}
>
<Text style={styles.stepCheck}>
{step.complete ? '?' : '?'}
</Text>

<View style={{ flex: 1 }}>
<Text style={styles.stepText}>
{step.title}: {step.prompt}
</Text>
{step.photoUri ? (
<ProgressPhoto
source={{ uri: step.photoUri }}
style={{ width: '100%', height: 90, borderRadius: 10, marginTop: 8 }}
/>
) : null}
</View>
</Pressable>
))}

<Pressable
style={styles.breakDownButton}
onPress={() =>
router.push('/procrastination/progress')
}
>
<Text style={styles.breakDownText}>
Open Break It Down Prompts ?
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
{completedCount}/{breakDownSteps.length}
</Text>
</View>

<View style={styles.rewardTrack}>
<View
style={[
styles.rewardFill,
{
width: `${Math.min(
(completedCount / breakDownSteps.length) * 100,
100
)}%`,
},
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
borderWidth: 1,
borderColor: '#DB8BFF',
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
borderWidth: 1,
borderColor: '#D9A3FF',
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

scanButton: {
backgroundColor: '#FFD33D',
borderRadius: 20,
paddingVertical: 14,
marginTop: 15,
alignItems: 'center',
},

scanButtonText: {
color: '#44135D',
fontSize: 18,
fontWeight: 'bold',
},

scanNote: {
color: '#EADCF2',
fontSize: 12,
textAlign: 'center',
marginTop: 9,
},

stepButton: {
backgroundColor: '#E8C7F6',
borderRadius: 17,
paddingVertical: 14,
paddingHorizontal: 14,
marginBottom: 10,
flexDirection: 'row',
alignItems: 'center',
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
borderWidth: 1,
borderColor: '#FFD33D',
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




