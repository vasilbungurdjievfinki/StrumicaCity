import React, { useState, useRef, useEffect } from 'react';
import { View, Text, Image,StyleSheet, Dimensions, Animated, Easing, TouchableOpacity, Alert } from 'react-native';
import MapView, {Marker, PROVIDER_GOOGLE} from 'react-native-maps';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';

interface MarkerData {
    id: number;
    latitude: number;
    longitude: number;
    description: string;
    typeOfProblem: number;
    status: number;
    timeCreated: string;
    meta: {
        likes: number;
        dislikes: number;
        userVote?: 'like' | 'dislike' | null;
    };
    user: {
        id: number;
        username: string;
    };
}

const problemIcons = {
    0: require('../icons/TrashBagIcon.png'),
    1: require('../icons/LightbulbIcon.png'),
    2: require('../icons/CarIcon.png'),
    3: require('../icons/ExclamationIcon.png'),
    4: require('../icons/TreeIcon.png'),
};

const problemColors = {
    0: '#a259ff',
    1: '#facc15',
    2: '#ef4444',
    3: '#6b7280',
    4: '#22c55e',
};

const MapScreen = () => {
    const [mapKey, setMapKey] = useState(0);

    const [markerData, setMarkerData] = useState<MarkerData[]>([]);
    const [selectedMarker, setSelectedMarker] = useState<MarkerData | null>(null);
    const slideAnim = useRef(new Animated.Value(300)).current;
    const router = useRouter();
    const [reportMode, setReportMode] = useState(false);

    const handleVote = async (type: 'like' | 'dislike') => {
        if (!selectedMarker) return;

        const userJson = await AsyncStorage.getItem('user');
        const tokenJson = await AsyncStorage.getItem('token');

        const user = userJson ? JSON.parse(userJson) : null;
        const token = tokenJson? tokenJson: null;

        if (!user) {
            Alert.alert('Грешка', 'Нема најавен корисник.');
            return;
        }

        const prevMeta = { ...selectedMarker.meta };

        let newLikes = prevMeta.likes ?? 0;
        let newDislikes = prevMeta.dislikes ?? 0;

        if (type === 'like') {
            if (prevMeta.userVote === 'like') {
                newLikes -= 1;
                prevMeta.userVote = null;
            } else {
                newLikes += 1;
                if (prevMeta.userVote === 'dislike') {
                    newDislikes -= 1;
                }
                prevMeta.userVote = 'like';
            }
        } else if (type === 'dislike') {
            if (prevMeta.userVote === 'dislike') {
                newDislikes -= 1;
                prevMeta.userVote = null;
            } else {
                newDislikes += 1;
                if (prevMeta.userVote === 'like') {
                    newLikes -= 1;
                }
                prevMeta.userVote = 'dislike';
            }
        }

        setSelectedMarker(prev =>
            prev
                ? {
                    ...prev,
                    meta: {
                        ...prev.meta,
                        likes: newLikes,
                        dislikes: newDislikes,
                        userVote: prevMeta.userVote,
                    },
                }
                : prev
        );

        try {
            const res = await fetch(`http://192.168.1.250:8000/api/reports/${selectedMarker.id}/vote`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`, // <-- add token here
                },
                body: JSON.stringify({ vote: type, user_id: user.username }),
            });

            console.log('Voting with:', { vote: type, user_id: user.username });
            console.log('Response status:', res.status);
            console.log('Selected marker id:', selectedMarker.id);
            console.log(`Request URL: http://192.168.1.250:8000/api/reports/${selectedMarker.id}/vote`);
            console.log(`token is ${token}`);


            if (!res.ok) throw new Error('Vote request failed');

            const data = await res.json();

            setSelectedMarker(prev =>
                prev
                    ? {
                        ...prev,
                        meta: {
                            ...prev.meta,
                            likes: data.likes,
                            dislikes: data.dislikes,
                        },
                    }
                    : prev
            );
        } catch (error) {
            console.error('Error voting:', error);
            setSelectedMarker(prev =>
                prev
                    ? {
                        ...prev,
                        meta: {
                            ...prev.meta,
                            likes: prevMeta.likes,
                            dislikes: prevMeta.dislikes,
                            userVote: prevMeta.userVote,
                        },
                    }
                    : prev
            );
        }
    };

    useEffect(() => {
        fetch('http://192.168.1.250:8000/api/reports')  // use your actual API URL
            .then(res => {
                console.log('Fetch response status:', res.status);
                return res.json();
            })
            .then(data => {
                console.log('Fetched data:', data);
                setMarkerData(data);
            })
            .catch(err => console.error('Failed to fetch marker data:', err));
    }, []);
    const handleMarkerPress = (marker) => {
        setSelectedMarker(marker);
        Animated.timing(slideAnim, {
            toValue: 0,
            duration: 300,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
        }).start();
    };

    const handleOpenDetails = () => {
        if (!selectedMarker) return;
        console.log('Pushing to details screen with ID:', selectedMarker.id);

        // Pass the marker ID or serialize the data in query params or state
        // Example using ID in the path:
        router.push(`/problemDetails/${selectedMarker.id}`);
    };

    useEffect(() => {
        if (!selectedMarker) {
            Animated.timing(slideAnim, {
                toValue: 300,
                duration: 300,
                useNativeDriver: true,
            }).start();
        }
    }, [selectedMarker]);

    return (
        <View style={styles.container}>
            <MapView
                key={mapKey}
                provider={PROVIDER_GOOGLE}
                // 👈 when key changes, MapView remounts

                style={styles.map}
                initialRegion={{
                    latitude: 41.4378,
                    longitude: 22.6427,
                    latitudeDelta: 0.05,
                    longitudeDelta: 0.05,
                }}
                onPress={(e) => {
                    if (reportMode) {
                        const { latitude, longitude } = e.nativeEvent.coordinate;
                        setReportMode(false); // auto-disable
                        router.push({
                            pathname: '/problemDetails/createReport',
                            params: { lat: latitude, lng: longitude },
                        });
                    }
                }}
            >
                {markerData.map((marker) => (
                    <Marker
                        key={marker.id}
                        coordinate={{ latitude: marker.latitude, longitude: marker.longitude }}
                        image={problemIcons[marker.typeOfProblem]}
                        tracksViewChanges={false}
                        onPress={() => handleMarkerPress(marker)}
                    />
                ))}
            </MapView>

            <Animated.View
                style={[
                    styles.infoCard,
                    {
                        borderLeftColor: selectedMarker ? problemColors[selectedMarker.typeOfProblem] : '#ccc',
                        borderTopColor: selectedMarker ? problemColors[selectedMarker.typeOfProblem] : '#ccc',
                    },
                ]}
            >
                {selectedMarker ? (
                    <>
                        <Text style={styles.description}>{selectedMarker.description}</Text>
                        <Text style={styles.username}>Од: @{selectedMarker.user?.username}</Text>
                        <Text style={styles.date}>
                            {new Date(selectedMarker.timeCreated)
                                .toLocaleDateString('mk-MK', {
                                    weekday: 'short',
                                    day: '2-digit',
                                    month: 'short',
                                    year: 'numeric',
                                })
                                .toUpperCase()
                                .replace('.', '')}{' '}
                            {new Date(selectedMarker.timeCreated).toLocaleTimeString('mk-MK', {
                                hour: '2-digit',
                                minute: '2-digit',
                            })}
                        </Text>

                        <View style={styles.reactionsRow}>
                            <TouchableOpacity onPress={() => handleVote('like')}>
                                <Text style={styles.reaction}>
                                    👍 {selectedMarker.meta?.likes ?? 0}
                                </Text>
                            </TouchableOpacity>

                            <TouchableOpacity onPress={() => handleVote('dislike')}>
                                <Text style={styles.reaction}>
                                    👎 {selectedMarker.meta?.dislikes ?? 0}
                                </Text>
                            </TouchableOpacity>
                        </View>

                        <TouchableOpacity style={styles.openLink} onPress={handleOpenDetails}>
                            <Text style={styles.openLinkText}>Отвори</Text>
                        </TouchableOpacity>
                    </>
                ) : (
                    <Text style={styles.placeholder}>Приближете на мапата за да ја изберете точната локација на проблемот.</Text>
                )}
            </Animated.View>
            <TouchableOpacity
                onPress={() => setReportMode(!reportMode)}
                style={[
                    styles.toggleButton,
                    { backgroundColor: reportMode ? '#22c55e' : '#d1d5db' },
                ]}
            >
                <Text style={styles.toggleButtonText}>
                    {reportMode ? '🚧 Откажи пријава' : '➕ Пријави проблем'}
                </Text>
            </TouchableOpacity>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    map: {
        width: Dimensions.get('window').width,
        height: '100%',
    },
    infoCard: {
        position: 'absolute',
        bottom: 0,
        width: '90%',
        alignSelf: 'center',
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 90,
        elevation: 6,
        shadowColor: '#000',
        shadowOpacity: 0.2,
        shadowOffset: { width: 0, height: 2 },
        shadowRadius: 6,
        borderLeftWidth: 6,
        borderTopWidth: 6,
    },
    description: {
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 8,
        fontFamily: 'Roboto',
        color: '#111',
    },
    username: {
        fontSize: 14,
        color: '#555',
        marginBottom: 4,
        fontFamily: 'Roboto',
    },
    date: {
        fontSize: 15, // much larger
        fontWeight: '700',
        color: '#222',
        marginBottom: 12,
        fontFamily: 'Roboto',
    },
    reactionsRow: {
        flexDirection: 'row',
        justifyContent: 'flex-start',
        gap: 20, // works in RN 0.70+, else use marginRight on first item
        marginBottom: 12,
    },
    reaction: {
        fontSize: 16,
        fontWeight: '500',
        color: '#333',
    },
    openLink: {
        position: 'absolute',
        right: 16,
        bottom: 16,
    },
    openLinkText: {
        color: '#3b82f6', // blue-ish
        fontWeight: '700',
        fontSize: 16,
        textDecorationLine: 'underline',
    },
    placeholder: {
        textAlign: 'center',
        color: '#666',
        fontSize: 14,
        fontStyle: 'italic',
    },
    toggleButton: {
        position: 'absolute',
        top: 60,
        right: 20,
        paddingVertical: 10,
        paddingHorizontal: 16,
        borderRadius: 8,
        elevation: 3,
    },
    toggleButtonText: {
        color: '#000',
        fontWeight: 'bold',
        fontSize: 14,
    },
    logo: {
        position: 'absolute',
        top: 20,
        left: 20,
        width: 150, // adjust size
        height: 80,
        zIndex: 10, // ensure it's above the map
    },

});

export default MapScreen;
