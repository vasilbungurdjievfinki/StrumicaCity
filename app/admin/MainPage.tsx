import React, { useEffect, useState } from "react";
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Alert } from "react-native";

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
        userVote?: "like" | "dislike" | null;
    };
    user: {
        id: number;
        username: string;
    };
}

const problemColors: Record<number, string> = {
    0: "#a259ff",
    1: "#facc15",
    2: "#ef4444",
    3: "#6b7280",
    4: "#22c55e",
};

export default function AdminPage() {
    const [markerData, setMarkerData] = useState<MarkerData[]>([]);
    const [selectedStatus, setSelectedStatus] = useState<Record<number, number>>({});

    useEffect(() => {
        fetch("http://192.168.1.250:8000/api/reports")
            .then((res) => res.json())
            .then((data) => {
                setMarkerData(data);
                // initialize selectedStatus with current status
                const initialStatus: Record<number, number> = {};
                data.forEach((item) => {
                    initialStatus[item.id] = item.status;
                });
                setSelectedStatus(initialStatus);
            })
            .catch((err) => console.error("Failed to fetch marker data:", err));
    }, []);

    const updateStatus = (id: number) => {
        const status = selectedStatus[id];
        fetch(`http://192.168.1.250:8000/api/reports/${id}/status/${status}`, {
            method: "PUT",
        })
            .then((res) => res.json())
            .then(() => {
                Alert.alert("Success", `Report #${id} status updated`);
                setMarkerData((prev) =>
                    prev.map((item) =>
                        item.id === id ? { ...item, status: status } : item
                    )
                );
            })
            .catch((err) => {
                console.error(err);
                Alert.alert("Error", "Failed to update status");
            });
    };

    const renderItem = ({ item }: { item: MarkerData }) => (
        <View
            style={[
                styles.card,
                { borderColor: problemColors[item.typeOfProblem] || "#000" },
            ]}
        >
            <Text style={styles.title}>
                #{item.id} — {item.user.username}
            </Text>
            <Text style={styles.description}>{item.description}</Text>
            <Text style={styles.meta}>
                📍 {item.latitude}, {item.longitude}
            </Text>
            <Text style={styles.meta}>
                🕒 {new Date(item.timeCreated).toLocaleString()}
            </Text>
            <View style={styles.row}>
                <Text style={styles.like}>👍 {item.meta.likes}</Text>
                <Text style={styles.dislike}>👎 {item.meta.dislikes}</Text>
            </View>
            <Text style={styles.status}>
                Статус: {item.status === 0 ? "Непреработен" : item.status === 1 ? "Преработен" : "Архивиран"}
            </Text>

            {/* Status selection buttons */}
            <View style={styles.statusButtons}>
                {[0, 1, 2].map((s) => {
                    // Determine background color based on selected status
                    let bgColor = "#fff";
                    if (selectedStatus[item.id] === s) {
                        if (s === 0) bgColor = "#ef4444"; // red
                        else if (s === 1) bgColor = "#facc15"; // yellow
                        else if (s === 2) bgColor = "#22c55e"; // green
                    }

                    return (
                        <TouchableOpacity
                            key={s}
                            style={[styles.statusOption, { backgroundColor: bgColor }]}
                            onPress={() =>
                                setSelectedStatus((prev) => ({ ...prev, [item.id]: s }))
                            }
                        >
                            <Text style={styles.statusOptionText}>
                                {s === 0 ? "Непреработен" : s === 1 ? "Преработен" : "Архивиран"}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </View>


            {/* Update button */}
            <TouchableOpacity
                style={styles.updateButton}
                onPress={() => updateStatus(item.id)}
            >
                <Text style={styles.updateButtonText}>Update Status</Text>
            </TouchableOpacity>
        </View>
    );

    return (
        <FlatList
            data={markerData}
            keyExtractor={(item) => item.id.toString()}
            renderItem={renderItem}
            contentContainerStyle={styles.container}
        />
    );
}

const styles = StyleSheet.create({
    container: { padding: 15 },
    card: {
        backgroundColor: "#fff",
        borderRadius: 12,
        padding: 15,
        marginBottom: 12,
        borderWidth: 3,
        shadowColor: "#000",
        shadowOpacity: 0.1,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 3 },
        elevation: 3,
    },
    title: { fontSize: 16, fontWeight: "700", marginBottom: 5, color: "#333" },
    description: { fontSize: 14, color: "#555", marginBottom: 8 },
    meta: { fontSize: 12, color: "#777", marginBottom: 4 },
    row: { flexDirection: "row", justifyContent: "space-between", marginTop: 8, marginBottom: 8 },
    like: { color: "green", fontWeight: "600" },
    dislike: { color: "red", fontWeight: "600" },
    status: { fontSize: 13, fontWeight: "600", color: "#007bff", marginTop: 5 },
    statusButtons: { flexDirection: "row", marginTop: 8},
    statusOption: {
        borderWidth: 1,
        borderColor: "#777",
        borderRadius: 6,
        paddingVertical: 4,
        paddingHorizontal: 8,
        marginRight: 5,
    },
    statusOptionSelected: {
        backgroundColor: "#007bff",
        borderColor: "#0056b3",
    },
    statusOptionText: {
        color: "#000",
        fontWeight: "600",
        fontSize: 12
    },
    updateButton: {
        backgroundColor: "#007bff",
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 6,
        alignSelf: "flex-start",
        marginTop: 5,
    },
    updateButtonText: { color: "#fff", fontWeight: "600" },
});
