import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRef, useState } from 'react';
import {
    ActivityIndicator, Alert,
    Keyboard,
    Modal,
    SafeAreaView,
    ScrollView,
    StatusBar,
    StyleSheet, Text,
    TextInput, TouchableOpacity,
    View
} from 'react-native';

export default function ScannerScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  
  const [inputCodigo, setInputCodigo] = useState('');
  const [cameraVisible, setCameraVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [flash, setFlash] = useState(false);
  const [produto, setProduto] = useState(null);

  const lockScan = useRef(false);

  // --- CONSULTA API ---
  const consultarAPI = async (codigoParaBuscar) => {
    try {
      // APONTANDO PARA O ARQUIVO NOVO (V2)
      const url = `https://jbbc.com.br/api_estoque/busca_v2.php?codigo=${codigoParaBuscar}`;
      
      console.log("Consultando URL:", url); // Ajuda a debugar

      const response = await fetch(url);
      const json = await response.json();
      
      if (json.encontrado) {
        return json.dados;
      }
      return null;
    } catch (error) {
      console.log("Erro no fetch:", error);
      return null;
    }
  };

  // --- LÓGICA DE BUSCA ---
  const buscarProduto = async (codigo) => {
    if (!codigo) return;

    setLoading(true);
    setProduto(null); 
    Keyboard.dismiss();

    let resultado = await consultarAPI(codigo);

    // Tentativa sem zero
    if (!resultado && codigo.startsWith('0')) {
        const codigoSemZero = codigo.replace(/^0+/, '');
        if (codigoSemZero !== codigo) {
            resultado = await consultarAPI(codigoSemZero);
        }
    }

    setLoading(false);

    if (resultado) {
        setProduto(resultado);
        // Usa o código retornado ou o digitado
        setInputCodigo(resultado.Cod_Barras || codigo);
    } else {
        setTimeout(() => {
            Alert.alert("Não Encontrado", `Produto ${codigo} não localizado.`);
        }, 500);
    }
  };

  // --- CÂMERA ---
  const abrirCamera = () => {
    if (!permission?.granted) {
      requestPermission();
      return;
    }
    lockScan.current = false;
    setCameraVisible(true);
  };

  const fecharCamera = () => {
    setCameraVisible(false);
  };

  const handleBarCodeScanned = ({ data }) => {
    if (lockScan.current === true) return;

    lockScan.current = true;
    setCameraVisible(false);
    setInputCodigo(data);
    buscarProduto(data);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#222" />
      
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Controle de Estoque</Text>
      </View>

      <View style={styles.content}>
        
        {/* INPUT */}
        <Text style={styles.labelInput}>Código do Produto:</Text>
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="Digite ou use a câmera..."
            placeholderTextColor="#999"
            value={inputCodigo}
            onChangeText={setInputCodigo}
            keyboardType="numeric"
            onSubmitEditing={() => buscarProduto(inputCodigo)}
          />
          <TouchableOpacity style={styles.btnSearch} onPress={() => buscarProduto(inputCodigo)}>
            <Ionicons name="search" size={24} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* BOTÃO SCANNER */}
        <TouchableOpacity style={styles.btnScanner} onPress={abrirCamera}>
          <Ionicons name="qr-code-outline" size={28} color="#fff" />
          <Text style={styles.btnScannerText}>LER CÓDIGO DE BARRAS</Text>
        </TouchableOpacity>

        {/* LOADING */}
        {loading && (
            <View style={styles.loadingArea}>
                <ActivityIndicator size="large" color="#2196F3" />
                <Text style={{marginTop:10, color:'#666'}}>Consultando filiais...</Text>
            </View>
        )}

        {/* RESULTADO (CARD) */}
        {produto && !loading && (
          <ScrollView style={styles.resultScroll} contentContainerStyle={{paddingBottom: 20}}>
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.prodTitle}>{produto.Desc_Produto}</Text>
              </View>
              
              <View style={styles.cardBody}>
                {/* Informações Gerais */}
                <View style={styles.rowInfo}>
                   <Text style={styles.label}>Preço Unit.:</Text>
                   <Text style={styles.price}>
                     R$ {produto.Preco_Venda_Und ? parseFloat(produto.Preco_Venda_Und).toFixed(2) : '0.00'}
                   </Text>
                </View>
                <View style={styles.rowInfo}>
                   <Text style={styles.label}>Cód. Barras:</Text>
                   <Text style={styles.valueSmall}>{produto.Cod_Barras}</Text>
                </View>

                <View style={styles.divider} />

                {/* Saldo Total Global */}
                <View style={styles.totalBox}>
                    <Text style={styles.totalLabel}>ESTOQUE TOTAL (Geral)</Text>
                    {/* Se não vier o global, usa o Estoque_Total normal */}
                    <Text style={styles.totalValue}>
                        {produto.Estoque_Global ? produto.Estoque_Global : produto.Estoque_Total}
                    </Text>
                </View>

                <View style={styles.divider} />

                <Text style={styles.sectionTitle}>Detalhe por Filial:</Text>

                {/* --- AQUI ESTAVA O ERRO (CORRIGIDO) --- */}
                {/* Verifica se produto.Filiais existe antes de tentar mapear */}
                {produto.Filiais && produto.Filiais.length > 0 ? (
                    produto.Filiais.map((item, index) => (
                        <View key={index} style={styles.filialRow}>
                            <View style={styles.filialIdBox}>
                                <Text style={styles.filialTitle}>LOJA {item.filial_id}</Text>
                            </View>
                            <View style={styles.filialInfo}>
                                <Text style={styles.filialSaldo}>Saldo: <Text style={{color:'#2196F3'}}>{item.saldo}</Text></Text>
                                <Text style={styles.filialLocal}>Local: {item.local || 'N/A'}</Text>
                            </View>
                        </View>
                    ))
                ) : (
                    // Caso não tenha lista de filiais (PHP antigo ou produto sem filial)
                    <View style={styles.filialRow}>
                        <View style={[styles.filialIdBox, {backgroundColor:'#999'}]}>
                            <Text style={styles.filialTitle}>PADRÃO</Text>
                        </View>
                        <View style={styles.filialInfo}>
                            <Text style={styles.filialSaldo}>Saldo: <Text style={{color:'#2196F3'}}>{produto.Estoque_Total}</Text></Text>
                            <Text style={styles.filialLocal}>Local: {produto.Pulmao || 'N/A'}</Text>
                        </View>
                    </View>
                )}

              </View>
            </View>
          </ScrollView>
        )}
      </View>

      {/* MODAL CÂMERA */}
      <Modal visible={cameraVisible} animationType="slide" onRequestClose={fecharCamera}>
        <View style={styles.cameraContainer}>
          <CameraView
            style={StyleSheet.absoluteFillObject}
            facing="back"
            enableTorch={flash}
            onBarcodeScanned={handleBarCodeScanned}
          >
            <View style={styles.cameraOverlay}>
              <TouchableOpacity style={styles.btnCloseCamera} onPress={fecharCamera}>
                <Ionicons name="close" size={30} color="#fff" />
              </TouchableOpacity>

              <View style={styles.miraContainer}>
                <View style={styles.mira} />
                <Text style={styles.textMira}>Posicione o código no quadrado</Text>
              </View>

              <TouchableOpacity style={styles.btnFlash} onPress={() => setFlash(!flash)}>
                <Ionicons name={flash ? "flash" : "flash-off"} size={24} color="#000" />
                <Text style={{marginLeft: 5, fontWeight:'bold'}}>Luz</Text>
              </TouchableOpacity>
            </View>
          </CameraView>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: { backgroundColor: '#222', padding: 20, paddingTop: 50, alignItems: 'center', borderBottomWidth: 4, borderBottomColor: '#FFD700' },
  headerTitle: { color: '#fff', fontSize: 22, fontWeight: 'bold' },
  
  content: { padding: 20, flex: 1 },
  loadingArea: { alignItems: 'center', marginTop: 30 },
  
  // Input
  labelInput: { color: '#333', marginBottom: 5, fontWeight: 'bold' },
  inputContainer: { flexDirection: 'row', marginBottom: 20, elevation: 2 },
  input: { flex: 1, backgroundColor: '#fff', height: 50, paddingHorizontal: 15, fontSize: 16, borderTopLeftRadius: 8, borderBottomLeftRadius: 8 },
  btnSearch: { backgroundColor: '#2196F3', width: 60, height: 50, justifyContent: 'center', alignItems: 'center', borderTopRightRadius: 8, borderBottomRightRadius: 8 },

  // Botão Scanner
  btnScanner: { flexDirection: 'row', backgroundColor: '#333', padding: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center', elevation: 4 },
  btnScannerText: { color: '#fff', fontWeight: 'bold', marginLeft: 10, fontSize: 16, textTransform: 'uppercase' },

  // Card Resultado
  resultScroll: { marginTop: 20 },
  card: { backgroundColor: '#fff', borderRadius: 12, elevation: 4, overflow: 'hidden', marginBottom: 20 },
  cardHeader: { backgroundColor: '#4CAF50', padding: 15 },
  prodTitle: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  cardBody: { padding: 20 },
  
  rowInfo: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8, alignItems: 'center' },
  label: { fontSize: 14, color: '#666' },
  valueSmall: { fontSize: 14, fontWeight: 'bold', color: '#333' },
  price: { fontSize: 20, fontWeight: 'bold', color: '#2E7D32' },
  divider: { height: 1, backgroundColor: '#eee', marginVertical: 15 },

  // Total Box
  totalBox: { alignItems: 'center', backgroundColor: '#E3F2FD', padding: 10, borderRadius: 8 },
  totalLabel: { fontSize: 12, fontWeight: 'bold', color: '#1565C0', marginBottom: 5 },
  totalValue: { fontSize: 30, fontWeight: 'bold', color: '#2196F3' },

  // Seção Filiais
  sectionTitle: { fontWeight: 'bold', fontSize: 16, marginBottom: 10, marginTop: 5, color: '#333' },
  filialRow: { flexDirection: 'row', backgroundColor: '#f9f9f9', padding: 12, borderRadius: 8, marginBottom: 8, borderWidth: 1, borderColor: '#eee', alignItems: 'center' },
  filialIdBox: { backgroundColor: '#333', padding: 8, borderRadius: 5, marginRight: 15 },
  filialTitle: { color: '#fff', fontWeight: 'bold', fontSize: 12 },
  filialInfo: { flex: 1, flexDirection: 'row', justifyContent: 'space-between' },
  filialSaldo: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  filialLocal: { fontSize: 14, color: '#666', fontStyle: 'italic' },

  // Câmera Modal
  cameraContainer: { flex: 1, backgroundColor: '#000' },
  cameraOverlay: { flex: 1, justifyContent: 'space-between', padding: 30, paddingTop: 50 },
  btnCloseCamera: { alignSelf: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)', padding: 8, borderRadius: 20 },
  miraContainer: { alignItems: 'center' },
  mira: { width: 280, height: 150, borderWidth: 2, borderColor: '#00FF00', borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.1)' },
  textMira: { color: '#fff', marginTop: 15, fontSize: 16, textShadowColor: 'rgba(0,0,0,0.8)', textShadowRadius: 5 },
  btnFlash: { alignSelf: 'center', flexDirection:'row', backgroundColor: '#fff', paddingVertical: 10, paddingHorizontal: 20, borderRadius: 30, alignItems: 'center' },
});