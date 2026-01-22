import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    TextInput,
    Button,
    Image,
    StyleSheet,
    StatusBar,
    Alert,
    TouchableOpacity,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';

export default function App() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [user, setUser] = useState(null);
    const router = useRouter();

    useEffect(() => {
        const loadUser = async () => {
            try {
                const userData = await AsyncStorage.getItem('user');
                if (userData) {
                    setUser(JSON.parse(userData));
                }
            } catch (e) {
                console.error('Failed to load user:', e);
            }
        };
        loadUser();
    }, []);

    const handleLogin = async () => {
        try {
            const response = await fetch('http://192.168.1.250:8000/api/login', {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    email: email.trim(),
                    password: password,
                }),
            });

            const data = await response.json();

            if (response.ok) {
                await AsyncStorage.setItem('token', data.access_token);
                await AsyncStorage.setItem('user', JSON.stringify(data.user));
                setUser(data.user);
                console.log(JSON.stringify((data.user)));
            } else {
                Alert.alert('Login Failed', data.message || 'Invalid credentials');
            }
        } catch (error) {
            console.error('Login error:', error);
            Alert.alert('Error', 'Could not connect to server');
        }
    };

    const handleLogout = async () => {
        try {
            await AsyncStorage.removeItem('token');
            await AsyncStorage.removeItem('user');
            setUser(null);
            setEmail('');
            setPassword('');
        } catch (e) {
            console.error('Logout error:', e);
        }
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle="dark-content" />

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

            {user ? (
                <View style={styles.form}>
                    <Text style={styles.greeting}>Здраво {user.username}</Text>
                    {user.is_admin && (
                        <TouchableOpacity style={styles.adminButton} onPress={() => router.push('/admin/MainPage')}>
                            <Text style={styles.adminButtonText}>
                                Администраторски панел
                            </Text>
                        </TouchableOpacity>                    )}
                    <Button title="Logout" onPress={handleLogout} color="#d9534f" />
                </View>
            ) : (
                <View style={styles.form}>
                    <TextInput
                        placeholder="Email"
                        value={email}
                        onChangeText={setEmail}
                        style={styles.input}
                        placeholderTextColor="#888"
                    />
                    <TextInput
                        placeholder="Password"
                        value={password}
                        onChangeText={setPassword}
                        secureTextEntry
                        style={styles.input}
                        placeholderTextColor="#888"
                    />
                    <Button title="Login" onPress={handleLogin} />
                    <TouchableOpacity onPress={() => router.push('/authentication/RegisterScreen')}>
                        <Text style={styles.registerLink}>
                            Don't have an account? Register
                        </Text>
                    </TouchableOpacity>
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f7fa',
        paddingTop: 15,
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
    logoImage: {
        height: '100%',           // fill container height
        width: 150,               // fixed width to prevent disappearing
    },
    mapImage: {
        width: '100%',
        height: 250,
        opacity: 0.6,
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
        marginBottom: 15,
        paddingHorizontal: 10,
        fontSize: 16,
    },
    greeting: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#333',
        textAlign: 'center',
        marginBottom: 15,
    },
    registerLink: {
        marginTop: 15,
        textAlign: 'center',
        color: '#007AFF',
        textDecorationLine: 'underline',
        fontSize: 16,
    },
    adminButton: {
        backgroundColor: "#007bff", // blue background
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 8,
        marginBottom: 15,
        shadowColor: "#000",
        shadowOpacity: 0.2,
        shadowRadius: 3,
        shadowOffset: { width: 0, height: 2 },
        elevation: 3, // shadow for Android
    },
    adminButtonText: {
        color: "#fff", // white text
        fontSize: 16,
        fontWeight: "600",
        textAlign: "center",
    },
});
