import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import {
    ActivityIndicator, Alert, Modal,
    SafeAreaView, StatusBar,
    StyleSheet, Text,
    TextInput, TouchableOpacity,
    View
} from 'react-native';

export default function ColetorScreen() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  
  // Estados
  const [etapa, setEtapa] = useState('scan'); // 'scan' ou 'form'
  const [loading, setLoading] = useState(false);
  const [cameraVisible, setCameraVisible] = useState(false);
  const [produto, setProduto] = useState(null);

  // Campos de input
  const [qtdCaixa, setQtdCaixa] = useState('');
  const [qtdUnidade, setQtdUnidade] = useState('');

  const lockScan = useRef(false);

  // --- 1. BUSCAR PRODUTO (Para pegar o nome) ---
  const buscarProduto = async (codigo) => {
    setLoading(true);
    try {
      // Reutiliza sua API de busca para pegar a descrição correta
      const response = await fetch(`https://jbbc.com.br/api_estoque/busca_v2.php?codigo=${codigo}`);
      const json = await response.json();
      
      if (json.encontrado) {
        setProduto(json.dados);
        setEtapa('form'); // Muda para a tela de formulário
      } else {
        // Se não achar, permite cadastrar mesmo assim ou avisa
        Alert.alert("Aviso", "Produto não cadastrado, mas você pode seguir.");
        setProduto({ Cod_Barras: codigo, Desc_Produto: "PRODUTO NÃO CADASTRADO" });
        setEtapa('form');
      }
    } catch (error) {
      Alert.alert("Erro", "Falha de conexão.");
    } finally {
      setLoading(false);
    }
  };

  // --- 2. SALVAR COLETA ---
  const salvarColeta = async () => {
    if (!qtdCaixa && !qtdUnidade) {
      Alert.alert("Atenção", "Digite pelo menos uma quantidade.");
      return;
    }

    setLoading(true);
    try {
      const dadosParaEnviar = {
        cod_barras: produto.Cod_Barras,
        descricao: produto.Desc_Produto,
        qtd_caixas: qtdCaixa || 0,
        qtd_unidades: qtdUnidade || 0
      };

      const response = await fetch('https://jbbc.com.br/api_estoque/salvar_coleta.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dadosParaEnviar)
      });

      const json = await response.json();

      if (json.sucesso) {
        Alert.alert("Sucesso", "Contagem salva!");
        resetarTela();
      } else {
        Alert.alert("Erro", json.mensagem);
      }
    } catch (error) {
      Alert.alert("Erro", "Falha ao salvar.");
    } finally {
      setLoading(false);
    }
  };

  const resetarTela = () => {
    setEtapa('scan');
    setProduto(null);
    setQtdCaixa('');
    setQtdUnidade('');
    setCameraVisible(false); // Fecha câmera se estiver aberta
    lockScan.current = false;
  };

  const handleBarCodeScanned = ({ data }) => {
    if (lockScan.current) return;
    lockScan.current = true;
    setCameraVisible(false);
    buscarProduto(data);
  };

  const abrirCamera = () => {
    if (!permission?.granted) requestPermission();
    lockScan.current = false;
    setCameraVisible(true);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#222" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Coletor de Dados</Text>
      </View>

      <View style={styles.content}>
        
        {/* ETAPA 1: SE NÃO TEM PRODUTO SELECIONADO */}
        {etapa === 'scan' && (
          <View style={{flex: 1, justifyContent: 'center'}}>
            <Text style={styles.instruction}>Bipe o produto para iniciar a contagem</Text>
            
            <TouchableOpacity style={styles.btnBigScan} onPress={abrirCamera}>
              <Ionicons name="barcode-outline" size={80} color="#fff" />
              <Text style={styles.btnBigText}>LER CÓDIGO</Text>
            </TouchableOpacity>

            {loading && <ActivityIndicator size="large" color="#2196F3" style={{marginTop:20}}/>}
          </View>
        )}

        {/* ETAPA 2: FORMULÁRIO DE CONTAGEM */}
        {etapa === 'form' && produto && (
          <View style={styles.formCard}>
            <Text style={styles.label}>Produto:</Text>
            <Text style={styles.prodTitle}>{produto.Desc_Produto}</Text>
            <Text style={styles.prodCode}>{produto.Cod_Barras}</Text>

            <View style={styles.divider} />

            <View style={styles.inputRow}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Qtd. Caixas</Text>
                <TextInput 
                  style={styles.input} 
                  keyboardType="numeric"
                  placeholder="0"
                  value={qtdCaixa}
                  onChangeText={setQtdCaixa}
                />
              </View>
              
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Qtd. Unidades</Text>
                <TextInput 
                  style={styles.input} 
                  keyboardType="numeric"
                  placeholder="0"
                  value={qtdUnidade}
                  onChangeText={setQtdUnidade}
                />
              </View>
            </View>

            <TouchableOpacity style={styles.btnSave} onPress={salvarColeta}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnSaveText}>CONFIRMAR E SALVAR</Text>}
            </TouchableOpacity>

            <TouchableOpacity style={styles.btnCancel} onPress={resetarTela}>
              <Text style={styles.btnCancelText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        )}

      </View>

      {/* CÂMERA MODAL */}
      <Modal visible={cameraVisible} animationType="slide">
        <CameraView 
            style={StyleSheet.absoluteFillObject} 
            facing="back"
            onBarcodeScanned={handleBarCodeScanned}
        >
             <View style={styles.cameraOverlay}>
                <TouchableOpacity style={styles.btnCloseCamera} onPress={() => setCameraVisible(false)}>
                  <Ionicons name="close" size={30} color="#fff" />
                </TouchableOpacity>
                <View style={styles.mira} />
                <Text style={{color:'#fff', marginTop:20}}>Aponte para o código</Text>
             </View>
        </CameraView>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f0f0' },
  header: { backgroundColor: '#222', padding: 20, paddingTop: 50, flexDirection: 'row', alignItems: 'center' },
  backBtn: { marginRight: 15 },
  headerTitle: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
  content: { flex: 1, padding: 20 },
  
  instruction: { textAlign: 'center', fontSize: 16, color: '#666', marginBottom: 30 },
  btnBigScan: { backgroundColor: '#333', padding: 40, borderRadius: 20, alignItems: 'center', elevation: 5 },
  btnBigText: { color: '#fff', fontWeight: 'bold', fontSize: 18, marginTop: 10 },

  // Formulário
  formCard: { backgroundColor: '#fff', borderRadius: 15, padding: 20, elevation: 5 },
  label: { color: '#888', fontSize: 12, textTransform: 'uppercase' },
  prodTitle: { fontSize: 20, fontWeight: 'bold', color: '#333', marginBottom: 5 },
  prodCode: { fontSize: 14, color: '#666', marginBottom: 15 },
  divider: { height: 1, backgroundColor: '#eee', marginVertical: 15 },
  
  inputRow: { flexDirection: 'row', justifyContent: 'space-between' },
  inputGroup: { width: '48%' },
  inputLabel: { fontWeight: 'bold', marginBottom: 5, color: '#333' },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 15, fontSize: 18, textAlign: 'center', backgroundColor: '#fafafa' },

  btnSave: { backgroundColor: '#4CAF50', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 20 },
  btnSaveText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  btnCancel: { padding: 15, alignItems: 'center', marginTop: 10 },
  btnCancelText: { color: '#d32f2f' },

  // Camera
  cameraOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  btnCloseCamera: { position: 'absolute', top: 50, right: 30 },
  mira: { width: 250, height: 150, borderWidth: 2, borderColor: '#00FF00' }
});