import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function Home() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Sistema de Estoque</Text>
        <Text style={styles.subtitle}>Selecione uma operação</Text>
      </View>

      <View style={styles.menuContainer}>
        {/* BOTÃO CONSULTAR */}
        <TouchableOpacity style={styles.card} onPress={() => router.push('/scanner')}>
          <View style={[styles.iconBox, { backgroundColor: '#E3F2FD' }]}>
            <Ionicons name="search" size={32} color="#2196F3" />
          </View>
          <View style={styles.textBox}>
            <Text style={styles.cardTitle}>CONSULTAR PREÇO</Text>
            <Text style={styles.cardDesc}>Verificar saldo, preço e local.</Text>
          </View>
          <Ionicons name="chevron-forward" size={24} color="#ccc" />
        </TouchableOpacity>

        {/* BOTÃO COLETAR */}
        <TouchableOpacity style={styles.card} onPress={() => router.push('/coletor')}>
          <View style={[styles.iconBox, { backgroundColor: '#E8F5E9' }]}>
            <Ionicons name="cube-outline" size={32} color="#4CAF50" />
          </View>
          <View style={styles.textBox}>
            <Text style={styles.cardTitle}>COLETAR / INVENTÁRIO</Text>
            <Text style={styles.cardDesc}>Bipar e contar estoque.</Text>
          </View>
          <Ionicons name="chevron-forward" size={24} color="#ccc" />
        </TouchableOpacity>
      </View>
      
      <Text style={styles.footer}>Versão 2.0 - JBBC</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  header: { backgroundColor: '#222', padding: 40, paddingTop: 60, borderBottomLeftRadius: 30, borderBottomRightRadius: 30 },
  title: { color: '#FFD700', fontSize: 24, fontWeight: 'bold' },
  subtitle: { color: '#fff', fontSize: 14, marginTop: 5 },
  menuContainer: { padding: 20, marginTop: -20 },
  card: { backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', padding: 20, marginBottom: 15, borderRadius: 15, elevation: 5 },
  iconBox: { width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  textBox: { flex: 1 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  cardDesc: { fontSize: 12, color: '#666' },
  footer: { textAlign: 'center', color: '#999', marginTop: 20 }
});