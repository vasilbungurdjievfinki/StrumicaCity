import React, { useState } from 'react';
import {View, Text, TextInput, Button, StyleSheet, Image, Alert, ScrollView, TouchableOpacity} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

const problemTypes = [
    { id: 0, label: 'Проблем со ѓубре', color: 'purple' },
    { id: 1, label: 'Проблем со електрична енергија', color: 'yellow' },
    { id: 2, label: 'Проблем со сообраќај', color: 'red' },
    { id: 3, label: 'Општ проблем', color: 'yellow' },
    { id: 4, label: 'Проблем во животна средина', color: 'green' },
];

export default function CreateReportScreen() {
    const { lat, lng } = useLocalSearchParams();
    const router = useRouter();

    const [description, setDescription] = useState('');
    const [typeOfProblem, setTypeOfProblem] = useState(0);
    const [location, setLocation] = useState('');
    const [photo, setPhoto] = useState<{
        uri: string;
        name: string;
        type: string;
    } | null>(null);

    const handlePickImage = async () => {
        const result = await ImagePicker.launchCameraAsync({
            allowsEditing: true,
            quality: 0.3,
        });

        if (!result.canceled && result.assets && result.assets.length > 0) {
            const asset = result.assets[0];
            setPhoto({
                uri: asset.uri,
                name: asset.fileName || 'photo.jpg',
                type: asset.type || 'image/jpeg',
            });
        }
    };

    const handleSubmit = async () => {
        const token = await AsyncStorage.getItem('token');

        if (!token) {
            Alert.alert('Грешка', 'Корисникот не е најавен.');
            return;
        }
        const formData = new FormData();
        formData.append('latitude', lat);
        formData.append('longitude', lng);
        formData.append('address', location || 'непозната');
        formData.append('description', description);
        formData.append('typeOfProblem', typeOfProblem);
        formData.append('status', 1);
        formData.append('timeCreated', new Date().toISOString());
        formData.append('meta', JSON.stringify({ likes: 0, dislikes: 0 }));
        const userJson = await AsyncStorage.getItem('user');
        const user = userJson ? JSON.parse(userJson) : null;

        if (!user) {
            Alert.alert('Грешка', 'Нема најавен корисник.');
            return;
        }

        formData.append(
            'user',
            JSON.stringify({
                id: user.id,
                username: user.username,
            })
        );

        if (photo) {
            formData.append('photo', {
                uri: photo.uri,
                name: 'photo.jpg',
                type: 'image/jpeg',
            });
        }

        try {
            const res = await fetch('http://192.168.1.250:8000/api/reports', {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: 'application/json',
                },
                body: formData,
            });

            if (res.ok) {
                Alert.alert('Успешно!', 'Проблемот е пријавен.');
                router.replace('../(tabs)/mapScreen');
            } else {
                const err = await res.text();
                Alert.alert('Грешка', err);
            }
        } catch (err) {
            console.error('Error:', err);
            Alert.alert('Грешка', 'Неуспешно поврзување со серверот.');
        }
    };

    return (
        <ScrollView contentContainerStyle={styles.container}>
            <Text style={styles.title}>Пријави Проблем</Text>

            <Text style={styles.label}>Опис</Text>
            <TextInput
                value={description}
                onChangeText={setDescription}
                style={styles.input}
                placeholder="Внеси опис на проблемот"
                multiline
            />

            <Text style={styles.label}>Локација</Text>
            <TextInput
                value={location}
                onChangeText={setLocation}
                style={styles.input}
                placeholder="Внеси адреса или опис на локацијата"
            />

            <Text style={styles.label}>Тип на проблем</Text>
            <View style={styles.buttonsContainer}>
                {problemTypes.map(({ id, label, color }) => (
                    <TouchableOpacity
                        key={id}
                        style={[
                            styles.button,
                            {
                                backgroundColor: typeOfProblem === id ? color : '#ccc',
                            },
                        ]}
                        activeOpacity={0.7}
                        onPress={() => setTypeOfProblem(id)}
                    >
                        <Text style={[styles.buttonText, { color: typeOfProblem === id ? '#fff' : '#333' }]}>
                            {label}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>

            <Text style={styles.label}>Слика</Text>
            {photo && <Image source={{ uri: photo.uri }} style={styles.preview} />}
            <Button title="Сликај" onPress={handlePickImage} />

            <View style={{ marginTop: 20 , marginBottom: 40 }}>
                <Button title="Поднеси пријава" onPress={handleSubmit} color="#3b82f6" />
            </View>
        </ScrollView>
    );
}


const styles = StyleSheet.create({
    container: {
        padding: 20,
        backgroundColor: '#fff',
        flexGrow: 1,
    },
    title: { fontSize: 20, fontWeight: 'bold', marginBottom: 20 },
    label: { fontWeight: 'bold', marginTop: 12 },
    input: {
        borderColor: '#ccc',
        borderWidth: 1,
        borderRadius: 6,
        padding: 10,
        marginTop: 6,
        marginBottom: 12,
        minHeight: 60,
    },
    buttonsContainer: {
        marginVertical: 10,
    },
    button: {
        paddingVertical: 14,
        borderRadius: 25, // big for elliptical shape
        marginBottom: 12,
        justifyContent: 'center',
        alignItems: 'center',
        width: '100%', // full width of container
    },
    buttonText: {
        fontSize: 16,
        fontWeight: '600',
    },
    preview: {
        width: '100%',
        height: 200,
        marginVertical: 12,
        borderRadius: 8,
    },
    cameraButton: {
        backgroundColor: '#3b82f6',
        borderRadius: 25,
        paddingVertical: 14,
        marginBottom: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    cameraButtonText: {
        color: 'white',
        fontWeight: 'bold',
        fontSize: 16,
    },
    submitButton: {
        backgroundColor: '#2563eb',
        borderRadius: 25,
        paddingVertical: 16,
        marginTop: 20,
        justifyContent: 'center',
        alignItems: 'center',
    },
    submitButtonText: {
        color: 'white',
        fontWeight: 'bold',
        fontSize: 18,
    },
});