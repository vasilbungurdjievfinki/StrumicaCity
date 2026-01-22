import React, { useEffect, useState } from "react";
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Button } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import moment from "moment";
import "moment/locale/mk"; // Macedonian locale
moment.locale("mk");

interface ArchivedReport {
    id: string;
    address?: string;
    description: string;
    typeOfProblem: number;
    timeCreated: string;

    created_at: string,
    timeSolved?: string;
}

const problemColors: Record<number, string> = {
    0: "#a259ff",
    1: "#facc15",
    2: "#ef4444",
    3: "#6b7280",
    4: "#22c55e",
};
const getSolveDuration = (created: string, solved?: string) => {
    if (!solved) return null;

    const start = moment(created);
    const end = moment(solved);
    const duration = moment.duration(end.diff(start));

    const days = Math.floor(duration.asDays());
    const hours = duration.hours();

    let result = "";
    if (days > 0) result += `${days} дена `;
    if (hours > 0 || days === 0) result += `${hours} часа`;

    return result.trim();
};

export default function SolvedReportsPage() {
    const [reports, setReports] = useState<ArchivedReport[]>([]);
    const [fromDate, setFromDate] = useState<Date | null>(null);
    const [toDate, setToDate] = useState<Date | null>(null);
    const [showFromPicker, setShowFromPicker] = useState(false);
    const [showToPicker, setShowToPicker] = useState(false);

    const fetchReports = () => {
        let from = fromDate;
        let to = toDate;

        // Default last 7 days if not set
        if (!from || !to) {
            to = new Date();
            from = new Date();
            from.setDate(to.getDate() - 7);
            setFromDate(from);
            setToDate(to);
        }

        const fromStr = moment(from).format("YYYY-MM-DD");
        const toStr = moment(to).format("YYYY-MM-DD");

        fetch(`http://192.168.1.250:8000/api/archivedReports?fromDate=${fromStr}&toDate=${toStr}`)
            .then((res) => res.json())
            .then((data) => setReports(data))
            .catch((err) => console.error(err));
    };

    useEffect(() => {
        fetchReports();
    }, []);

    const renderItem = ({ item }: { item: ArchivedReport }) => (
        <View style={[styles.card, { borderColor: problemColors[item.typeOfProblem] || "#000" }]}>
            <Text style={styles.title}>📍 {item.address}</Text>
            <Text style={styles.description}>{item.description}</Text>
            <Text style={styles.meta}>
                Датум на решавање: {moment(item.created_at).format("dddd D MMMM YYYY, HH:mm")}
            </Text>
            <Text style={styles.meta}>
                Датум на пријава: {moment(item.timeCreated).format("dddd D MMMM YYYY, HH:mm")}
            </Text>
            <Text style={styles.solveTime}>
                ✅ Време на решавање: {getSolveDuration(item.timeCreated, item.created_at)}
            </Text>
        </View>
    );

    return (
        <View style={{ flex: 1 }}>
            <View style={styles.filterContainer}>
                <TouchableOpacity onPress={() => setShowFromPicker(true)} style={styles.dateButton}>
                    <Text>{fromDate ? moment(fromDate).format("YYYY-MM-DD") : "Select From"}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setShowToPicker(true)} style={styles.dateButton}>
                    <Text>{toDate ? moment(toDate).format("YYYY-MM-DD") : "Select To"}</Text>
                </TouchableOpacity>
                <Button title="Fetch" onPress={fetchReports} />
            </View>

            {showFromPicker && (
                <DateTimePicker
                    value={fromDate || new Date()}
                    mode="date"
                    display="default"
                    onChange={(e, date) => {
                        setShowFromPicker(false);
                        if (date) setFromDate(date);
                    }}
                />
            )}
            {showToPicker && (
                <DateTimePicker
                    value={toDate || new Date()}
                    mode="date"
                    display="default"
                    onChange={(e, date) => {
                        setShowToPicker(false);
                        if (date) setToDate(date);
                    }}
                />
            )}

            <FlatList
                data={reports}
                keyExtractor={(item) => item.id}
                renderItem={renderItem}
                contentContainerStyle={styles.container}
            />
        </View>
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
    filterContainer: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-around",
        marginTop:50,
        padding: 10,
    },
    dateButton: {
        padding: 8,
        borderWidth: 1,
        borderColor: "#ccc",
        borderRadius: 6,
    },
    solveTime: {
        fontSize: 13,
        fontWeight: "700",   // bold
        color: "#444",       // slightly darker than regular meta
        marginTop: 4,
    },
});
