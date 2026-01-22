import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    ActivityIndicator,
    Image,
    TextInput,
    TouchableOpacity,
    Alert, TouchableWithoutFeedback, KeyboardAvoidingView, Platform, Keyboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ProblemDetailsScreen = () => {
    const { id } = useLocalSearchParams();

    type MarkerDetailsType = {
        id: string;
        latitude: number;
        longitude: number;
        address: string;
        description: string;
        typeOfProblem: number;
        status: number;
        timeCreated: string;
        meta?: {
            likes?: number;
            dislikes?: number;
            [key: string]: any;
        };
        user?: {
            username: string;
            [key: string]: any;
        };
        photoUrl?: string;
        comments?: Array<{
            id: number | string;
            report_id: number | string;
            user: string;
            is_admin:boolean,
            text: string;
            likes: number;
            dislikes: number;
        }>;
    };

    const [markerDetails, setMarkerDetails] = useState<MarkerDetailsType | null>(null);
    const [loading, setLoading] = useState(true);
    const [imageError, setImageError] = useState(false);
    const [commentText, setCommentText] = useState('');
    const [posting, setPosting] = useState(false);
    const [user, setUser] = useState(null);

    useEffect(() => {
        AsyncStorage.getItem('user').then(json => {
            if (json) setUser(JSON.parse(json));
        });
    }, []);

    const fetchDetails = () => {
        setLoading(true);
        fetch(`http://192.168.1.250:8000/api/reports/${id}`)
            .then(res => res.json())
            .then(data => {
                setMarkerDetails(data);
                setLoading(false);
            })
            .catch(err => {
                console.error('Failed to fetch report:', err);
                setLoading(false);
            });
    };

    useEffect(() => {
        if (id) {
            fetchDetails();
        }
    }, [id]);

    const handleCommentVote = async (commentId, voteType) => {
        if (!user) {
            Alert.alert('Грешка', 'Нема најавен корисник.');
            return;
        }

        try {
            const res = await fetch(`http://192.168.1.250:8000/api/comments/${commentId}/vote`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    vote: voteType,
                    username: user.username,
                }),
            });

            if (!res.ok) {
                const errData = await res.json();
                throw new Error(errData.error || 'Грешка при гласање');
            }

            const data = await res.json();

            setMarkerDetails(prev => {
                if (!prev) return prev;
                const updatedComments = prev.comments.map(comment => {
                    if (comment.id === commentId) {
                        return { ...comment, likes: data.likes, dislikes: data.dislikes };
                    }
                    return comment;
                });
                return { ...prev, comments: updatedComments };
            });
        } catch (error) {
            Alert.alert('Грешка', error.message);
        }
    };

    const handlePostComment = async () => {
        const userJson = await AsyncStorage.getItem('user');
        const tokenJson = await AsyncStorage.getItem('token');

        const user = userJson ? JSON.parse(userJson) : null;
        const token = tokenJson? tokenJson: null;

        if (!commentText.trim()) {
            Alert.alert('Грешка', 'Внесете коментар пред да пратите.');
            return;
        }

        if (!user) {
            Alert.alert('Грешка', 'Нема најавен корисник.');
            return;
        }

        setPosting(true);

        try {
            const res = await fetch(`http://192.168.1.250:8000/api/reports/${id}/comment`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    text: commentText.trim(),
                    user: user.username,
                }),
            });

            if (!res.ok) {
                const errData = await res.json();
                throw new Error(errData.error || 'Неуспешно постирање на коментар');
            }

            await res.json();
            setCommentText('');
            fetchDetails();
        } catch (error) {
            Alert.alert('Грешка', error.message);
        } finally {
            setPosting(false);
        }
    };

    if (loading) {
        return <ActivityIndicator style={{ flex: 1 }} size="large" color="#666" />;
    }

    if (!markerDetails) {
        return <Text>Не е пронајден проблемот со ID: {id}</Text>;
    }

    return (
        <KeyboardAvoidingView
            style={{ flex: 1, backgroundColor: '#fff' }}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 80 : 0} // adjust offset as needed
        >
            <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <FlatList
            data={markerDetails.comments ?? []}
            keyExtractor={item => item.id.toString()}
            ListHeaderComponent={
                <>
                    <View style={styles.headerContainer}>
                        <Text style={styles.title}>Детали за Проблем</Text>

                        <Text style={styles.label}>Локација:</Text>
                        <Text style={styles.text}>{markerDetails.address}</Text>

                        <Text style={styles.label}>Опис:</Text>
                        <Text style={styles.text}>{markerDetails.description}</Text>

                        <Text style={styles.label}>Тип:</Text>
                        <Text style={styles.text}>#{markerDetails.typeOfProblem}</Text>

                        <Text style={styles.label}>Статус:</Text>
                        <Text style={styles.text}>
                            {markerDetails.status === 1 ? '🟡 Во процес' : '🟢 Решено'}
                        </Text>

                        <Text style={styles.label}>Корисник:</Text>
                        <Text style={styles.text}>@{markerDetails.user?.username}</Text>

                        <Text style={styles.label}>Додадено:</Text>
                        <Text style={styles.text}>
                            {new Date(markerDetails.timeCreated).toLocaleString('mk-MK')}
                        </Text>

                        <View style={styles.reactions}>
                            <Ionicons name="thumbs-up" size={20} color="green" />
                            <Text style={styles.reactionText}>{markerDetails.meta?.likes ?? 0}</Text>
                            <Ionicons name="thumbs-down" size={20} color="red" style={{ marginLeft: 16 }} />
                            <Text style={styles.reactionText}>{markerDetails.meta?.dislikes ?? 0}</Text>
                        </View>

                        {markerDetails.photoUrl && !imageError ? (
                            <Image
                                source={{ uri: markerDetails.photoUrl }}
                                style={styles.photo}
                                resizeMode="contain"
                                onError={() => setImageError(true)}
                            />
                        ) : null}

                        <Text style={[styles.title, { marginTop: 24 }]}>Коментари</Text>
                    </View>
                </>
            }
            renderItem={({ item }) => (
                <View style={[
                    styles.commentBox,
                    item.is_admin && { backgroundColor: '#FFD700' }, // gold for admins
                ]}>
                    <Text style={styles.commentUser}>@{item.user}</Text>
                    <Text style={styles.commentText}>{item.text}</Text>
                    <View style={styles.commentReactions}>
                        <TouchableOpacity
                            onPress={() => handleCommentVote(item.id, 'like')}
                            style={{ flexDirection: 'row', alignItems: 'center' }}
                        >
                            <Ionicons name="thumbs-up" size={16} color="green" style={{ marginRight: 4 }} />
                            <Text style={styles.commentReactionText}>{item.likes}</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={() => handleCommentVote(item.id, 'dislike')}
                            style={{ flexDirection: 'row', alignItems: 'center', marginLeft: 16 }}
                        >
                            <Ionicons name="thumbs-down" size={16} color="red" style={{ marginRight: 4 }} />
                            <Text style={styles.commentReactionText}>{item.dislikes}</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            )}
            ListFooterComponent={
                <View style={styles.commentInputContainer}>
                    <TextInput
                        style={styles.commentInput}
                        placeholder="Напиши коментар..."
                        value={commentText}
                        onChangeText={setCommentText}
                        maxLength={100}
                        editable={!posting}
                    />
                    <TouchableOpacity
                        style={[styles.postButton, posting && { opacity: 0.5 }]}
                        onPress={handlePostComment}
                        disabled={posting}
                    >
                        <Text style={styles.postButtonText}>{posting ? 'Прати...' : 'Прати'}</Text>
                    </TouchableOpacity>
                </View>
            }
            contentContainerStyle={{ paddingBottom: 200, paddingHorizontal: 20 }}
            style={{ backgroundColor: '#fff' }}
        />
            </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
    );
};

const styles = StyleSheet.create({
    headerContainer: {
        marginBottom: 24,
    },
    container: { flex: 1, backgroundColor: '#fff' },
    title: { fontSize: 22, fontWeight: 'bold', marginBottom: 12 },
    label: { fontWeight: '600', marginTop: 10, fontSize: 16 },
    text: { fontSize: 16 },
    reactions: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
    reactionText: { marginLeft: 4, fontSize: 16 },
    commentBox: { marginTop: 16, padding: 12, borderRadius: 8, backgroundColor: '#f4f4f4' },
    commentUser: { fontWeight: 'bold', marginBottom: 4 },
    commentText: { fontSize: 15, marginBottom: 6 },
    commentReactions: { flexDirection: 'row', alignItems: 'center' },
    commentReactionText: { marginLeft: 4 },
    photo: { width: '100%', height: 200, borderRadius: 8, marginVertical: 12 },

    commentInputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 24,
    },
    commentInput: {
        flex: 1,
        borderColor: '#ccc',
        borderWidth: 1,
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 8,
        fontSize: 16,
        marginRight: 8,
        marginBottom:8
    },
    postButton: {
        backgroundColor: '#22c55e',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 8,
    },
    postButtonText: {
        color: '#fff',
        fontWeight: 'bold',
    },
});

export default ProblemDetailsScreen;
