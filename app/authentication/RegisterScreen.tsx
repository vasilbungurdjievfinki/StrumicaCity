import React, { useState } from 'react';
import {
    View,
    Text,
    TextInput,
    Button,
    Image,
    StyleSheet,
    StatusBar,
    Alert,
    ScrollView,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';

export default function RegisterScreen() {
    const [form, setForm] = useState({
        username: '',
        email: '',
        name: '',
        surname: '',
        dob: '',
        location: '',
        password: '',
        password_confirmation: '',
    });

    const router = useRouter();

    const handleChange = (field, value) => {
        setForm({ ...form, [field]: value });
    };

    const handleRegister = async () => {
        try {
            const response = await fetch('http://192.168.1.250:8000/api/register', {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(form),
            });

            const data = await response.json();

            if (response.ok) {
                await AsyncStorage.setItem('token', data.access_token);
                await AsyncStorage.setItem('user', JSON.stringify(data.user));
                Alert.alert('Успешна регистрација', 'Добредојде, ' + data.user.username);
                router.push('/');  // Navigate to index/home after success
            } else {
                let errorMsg = 'Грешка при регистрација';
                if (data.errors) {
                    errorMsg = Object.values(data.errors).flat().join('\n');
                } else if (data.message) {
                    errorMsg = data.message;
                }
                Alert.alert('Неуспешно', errorMsg);
            }
        } catch (error) {
            console.error('Registration error:', error);
            Alert.alert('Грешка', 'Проблем со серверот');
        }
    };

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0}
        >

            <StatusBar barStyle="dark-content" />
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
            >
                <View style={styles.header}>
                    <Image
                        source={require('@/assets/logo.png')} // change path if needed
                        style={styles.logoImage}
                        resizeMode="contain"
                    />
                </View>

                <Image
                    source={require('@/assets/map.jpg')}
                    style={styles.mapImage}
                    resizeMode="cover"
                />

                <View style={styles.form}>
                    <TextInput
                        placeholder="Username"
                        style={styles.input}
                        onChangeText={(v) => handleChange('username', v)}
                        autoCapitalize="none"
                    />
                    <TextInput
                        placeholder="Email"
                        style={styles.input}
                        onChangeText={(v) => handleChange('email', v)}
                        keyboardType="email-address"
                        autoCapitalize="none"
                    />
                    <TextInput
                        placeholder="Name"
                        style={styles.input}
                        onChangeText={(v) => handleChange('name', v)}
                    />
                    <TextInput
                        placeholder="Surname"
                        style={styles.input}
                        onChangeText={(v) => handleChange('surname', v)}
                    />
                    <TextInput
                        placeholder="Date of Birth (YYYY-MM-DD)"
                        style={styles.input}
                        onChangeText={(v) => handleChange('dob', v)}
                    />
                    <TextInput
                        placeholder="Location"
                        style={styles.input}
                        onChangeText={(v) => handleChange('location', v)}
                    />
                    <TextInput
                        placeholder="Password"
                        secureTextEntry
                        style={styles.input}
                        onChangeText={(v) => handleChange('password', v)}
                    />
                    <TextInput
                        placeholder="Confirm Password"
                        secureTextEntry
                        style={styles.input}
                        onChangeText={(v) => handleChange('password_confirmation', v)}
                    />
                    <Button title="Register" onPress={handleRegister} />
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f7fa',
        paddingTop: 40,
    },
    scrollContent: {
        paddingBottom: 40,
    },
    header: {
        marginTop:25,
        height: 50,              // small header
        paddingHorizontal: 10,   // space from edge
        justifyContent: 'center',
        alignItems: 'flex-start', // push logo left
        backgroundColor: '#f5f7fa', // optional so it blends
        marginBottom:10
    },
    logo: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#333',
    },
    mapImage: {
        width: '100%',
        height: 150,
        opacity: 0.3,
        marginBottom: 20,
    },
    form: {
        paddingHorizontal: 20,
        marginTop: 10,
    },
    input: {
        height: 50,
        backgroundColor: '#fff',
        borderColor: '#ccc',
        borderWidth: 1,
        borderRadius: 8,
        marginBottom: 10,
        paddingHorizontal: 10,
        fontSize: 16,
    },
    logoImage: {
        height: '100%',           // fill container height
        width: 150,               // fixed width to prevent disappearing
    }
});
