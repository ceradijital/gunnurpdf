import React from 'react';
import { Page, Text, View, Document, StyleSheet, Image, Font } from '@react-pdf/renderer';
import { Order, Customer, OrderItem, PaymentItem, Bank, UsedVehicle } from '../types';

Font.register({
  family: 'Roboto',
  fonts: [
    { src: '/assets/Roboto-Regular.ttf' },
    { src: '/assets/Roboto-Bold.ttf', fontWeight: 'bold' },
    { src: '/assets/Roboto-Italic.ttf', fontStyle: 'italic' },
    { src: '/assets/Roboto-BoldItalic.ttf', fontWeight: 'bold', fontStyle: 'italic' },
  ],
});

const styles = StyleSheet.create({
  page: { fontFamily: 'Roboto', fontSize: 9, padding: '15mm', color: '#333' },
  pageContainer: { display: 'flex', flexDirection: 'column', height: '100%' },
  contentWrapper: { flexGrow: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomWidth: 2,
    borderBottomColor: '#333',
    paddingBottom: 8,
    marginBottom: 12,
  },
  logo: { width: 150 },
  companyInfo: { textAlign: 'right' },
  companyName: { fontSize: 14, fontWeight: 'bold', color: '#000' },
  companyDetails: { fontSize: 8, marginTop: 2 },
  title: { textAlign: 'center', marginBottom: 12 },
  titleText: { fontSize: 20, fontWeight: 'bold' },
  infoSection: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12
  },
  infoBox: {
    borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 10, flex: 1,
  },
  infoBoxTitle: {
    fontSize: 11, fontWeight: 'bold', marginBottom: 8,
    borderBottomWidth: 1, borderBottomColor: '#ccc', paddingBottom: 4,
  },
  infoText: { marginBottom: 5, fontSize: 9 },
  infoLabel: { fontWeight: 'bold' },
  stampColumn: {
      flex: 1,
      flexDirection: 'column',
      gap: 10,
  },
  stampBox: {
      borderWidth: 1,
      borderColor: '#555',
      borderRadius: 8,
      height: 65,
      padding: '4px 8px',
  },
  stampBoxTitle: {
      fontSize: 10,
      fontWeight: 'bold',
      textAlign: 'center',
      marginBottom: 2,
  },
  tradeInSection: {
    borderColor: '#f0ad4e', backgroundColor: '#fcf8e3',
    borderRadius: 8, padding: 10, marginBottom: 12,
  },
  tradeInTitle: { color: '#8a6d3b' },
  tableHeader: {
    flexDirection: 'row', backgroundColor: '#eee', borderBottomWidth: 1, borderBottomColor: '#ccc',
  },
  tableRow: {
    flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#ccc',
  },
  tableColHeader: {
    padding: 4, fontSize: 8, fontWeight: 'bold',
  },
  tableCol: {
    padding: 4, fontSize: 8,
  },
  productCol: { width: '25%' },
  chassisCol: { width: '20%' },
  detailCol: { width: '15%' },
  quantityCol: { width: '10%', textAlign: 'center' },
  priceCol: { width: '15%', textAlign: 'right' },
  totalCol: { width: '15%', textAlign: 'right' },
  summaryContainer: {
    flexDirection: 'row', justifyContent: 'flex-end', marginTop: 12,
  },
  summary: { width: '45%' },
  summaryRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    padding: '5px 8px', borderBottomWidth: 1, borderBottomColor: '#ccc',
  },
  totalRow: { fontSize: 10, fontWeight: 'bold' },
  discountTotal: { color: '#d9534f', fontWeight: 'bold' },
  paidTotal: { color: '#28a745', fontWeight: 'bold' },
  remainingDebtRow: { color: '#d9534f' },
  notesSection: {
    marginTop: 10,
    marginBottom: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    backgroundColor: '#fafafa',
  },
  notesTitle: {
    fontSize: 11,
    fontWeight: 'bold',
    marginBottom: 6,
    color: '#444'
  },
  notesText: {
    fontSize: 9,
    fontStyle: 'italic',
    color: '#555'
  },
  footer: {
    marginTop: 'auto', paddingTop: '10mm', fontSize: 9,
  },
  signatures: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingTop: 15, gap: 60,
  },
  signatureBox: {
    paddingTop: 40, borderTopWidth: 1,
    borderTopColor: '#000', textAlign: 'center', flex: 1,
  },
});

interface OrderPDFProps {
  order: Order;
  customer: Customer;
  orderItems: (OrderItem & { product?: any; discount?: any })[];
  paymentItems: (PaymentItem & { bank: Bank | null, used_vehicle: UsedVehicle | null })[];
  logoBase64: string;
}

const formatLira = (amount: number = 0) =>
  amount.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const OrderPDFDocument = ({ order, customer, orderItems, paymentItems, logoBase64 }: OrderPDFProps) => {
  const statusLabels: Record<string, string> = {
    draft: 'Taslak', confirmed: 'Onaylandı', completed: 'Tamamlandı', cancelled: 'İptal',
  };

  const paymentMethodLabels: Record<string, string> = {
    cash: 'Nakit', credit_card: 'Kredi Kartı', bank_transfer: 'Havale/EFT',
    installment: 'Taksitli', credit: 'Kredili', swap: '2.El Takas',
  };

  const tradeInPayment = paymentItems.find(p => p.payment_method === 'swap' && p.used_vehicle);
  const subTotal = orderItems.reduce((sum, item) => sum + (item.original_price || 0) * (item.quantity || 1), 0);
  const totalDiscount = orderItems.reduce((sum, item) => sum + (item.discount_amount || 0) * (item.quantity || 1), 0);
  const totalPaid = order.total_amount - (order.remaining_amount || 0);

  return (
    <Document title={`Siparis_${order.id.slice(0, 8)}`}>
      <Page size="A4" style={styles.page}>
        <View style={styles.pageContainer}>
          <View style={styles.contentWrapper}>
            {/* Header */}
            <View style={styles.header}>
              {logoBase64 && logoBase64.startsWith('data:image/') && (
                <Image style={styles.logo} src={logoBase64} />
              )}
              <View style={styles.companyInfo}>
                <Text style={styles.companyName}>GÜNNUR MOTOR OTOMOTİV</Text>
                <Text style={styles.companyDetails}>Dokuzkavaklar Mah. Şehit İlker Kocabıyık Cad. No:3</Text>
                <Text style={styles.companyDetails}>Pamukkale / DENİZLİ</Text>
                <Text style={styles.companyDetails}>Tel: +90 (258) 251 2016</Text>
              </View>
            </View>

            {/* Title */}
            <View style={styles.title}>
              <Text style={styles.titleText}>SİPARİŞ FORMU</Text>
            </View>

            {/* Info Section */}
            <View style={styles.infoSection} wrap={false}>
              <View style={styles.infoBox}>
                <Text style={styles.infoBoxTitle}>MÜŞTERİ BİLGİLERİ</Text>
                <Text style={styles.infoText}><Text style={styles.infoLabel}>Ad Soyad:</Text> {customer.first_name} {customer.last_name}</Text>
                {/* --- DOĞUM TARİHİ BURAYA EKLENDİ --- */}
                <Text style={styles.infoText}><Text style={styles.infoLabel}>Doğum Tarihi:</Text> {customer.birth_date ? new Date(customer.birth_date).toLocaleDateString('tr-TR') : 'Belirtilmemiş'}</Text>
                <Text style={styles.infoText}><Text style={styles.infoLabel}>TC Kimlik:</Text> {customer.tc_identity || 'Belirtilmemiş'}</Text>
                <Text style={styles.infoText}><Text style={styles.infoLabel}>Kimlik Seri No:</Text> {customer.tc_serial || 'N/A'}</Text>
                <Text style={styles.infoText}><Text style={styles.infoLabel}>Telefon:</Text> {customer.phone}</Text>
                <Text style={styles.infoText}><Text style={styles.infoLabel}>E-posta:</Text> {customer.email || 'Belirtilmemiş'}</Text>
                <Text style={styles.infoText}><Text style={styles.infoLabel}>Adres:</Text> {customer.address || 'Belirtilmemiş'}</Text>
              </View>

              <View style={styles.infoBox}>
                <Text style={styles.infoBoxTitle}>SİPARİŞ BİLGİLERİ</Text>
                <Text style={styles.infoText}><Text style={styles.infoLabel}>Sipariş No:</Text> #{order.id.slice(0, 8)}</Text>
                <Text style={styles.infoText}><Text style={styles.infoLabel}>Sipariş Tarihi:</Text> {new Date(order.order_date).toLocaleDateString('tr-TR')}</Text>
                <Text style={styles.infoText}><Text style={styles.infoLabel}>Sipariş Durumu:</Text> {statusLabels[order.status]}</Text>
              </View>
              
              <View style={styles.stampColumn}>
                <View style={styles.stampBox}>
                    <Text style={styles.stampBoxTitle}>Garanti Durumu</Text>
                </View>
                <View style={styles.stampBox}>
                    <Text style={styles.stampBoxTitle}>Tebligat</Text>
                </View>
              </View>
            </View>

            {/* Trade-In Vehicle Section */}
            {tradeInPayment?.used_vehicle && (
              <View style={styles.tradeInSection}>
                <Text style={[styles.infoBoxTitle, styles.tradeInTitle]}>TAKAS ARAÇ BİLGİLERİ</Text>
                <Text style={styles.infoText}><Text style={styles.infoLabel}>Ruhsat Sahibi:</Text> {tradeInPayment.used_vehicle.owner_name}</Text>
                <Text style={styles.infoText}><Text style={styles.infoLabel}>Plaka:</Text> {tradeInPayment.used_vehicle.license_plate}</Text>
                <Text style={styles.infoText}><Text style={styles.infoLabel}>Telefon:</Text> {tradeInPayment.used_vehicle.phone_number || 'Belirtilmemiş'}</Text>
              </View>
            )}

            {/* Order Items */}
            <Text style={styles.infoBoxTitle}>SİPARİŞ KALEMLERİ</Text>
            <View style={styles.tableHeader}>
              <Text style={{ ...styles.tableColHeader, ...styles.productCol }}>ÜRÜN</Text>
              <Text style={{ ...styles.tableColHeader, ...styles.chassisCol }}>ŞASE NO</Text>
              <Text style={{ ...styles.tableColHeader, ...styles.detailCol }}>DETAY</Text>
              <Text style={{ ...styles.tableColHeader, ...styles.quantityCol }}>ADET</Text>
              <Text style={{ ...styles.tableColHeader, ...styles.priceCol }}>FİYAT</Text>
              <Text style={{ ...styles.tableColHeader, ...styles.totalCol }}>TOPLAM</Text>
            </View>
            {orderItems.map((item, i) => {
              const details = (item as any).details || {};
              const variant = details.selectedVariant || {};
              return (
                <View style={styles.tableRow} key={i} wrap={false}>
                  <Text style={{ ...styles.tableCol, ...styles.productCol }}>
                    {item.product?.model?.brand?.name} {item.product?.model?.name}
                  </Text>
                  <Text style={{ ...styles.tableCol, ...styles.chassisCol }}>
                    {details.chassis_number || 'N/A'}
                  </Text>
                  <Text style={{ ...styles.tableCol, ...styles.detailCol }}>
                    {variant?.color || '-'} / {variant?.modelYear || '-'}
                  </Text>
                  <Text style={{ ...styles.tableCol, ...styles.quantityCol }}>{item.quantity}</Text>
                  <Text style={{ ...styles.tableCol, ...styles.priceCol }}>₺{formatLira(item.unit_price)}</Text>
                  <Text style={{ ...styles.tableCol, ...styles.totalCol }}>₺{formatLira(item.total_price)}</Text>
                </View>
              );
            })}

            {/* Notes */}
            {order.notes && (
                <View style={styles.notesSection} wrap={false}>
                    <Text style={styles.notesTitle}>SİPARİŞ NOTLARI</Text>
                    <Text style={styles.notesText}>{order.notes}</Text>
                </View>
            )}

            {/* Payment Items */}
            <Text style={[styles.infoBoxTitle, { marginTop: 10 }]}>ÖDEME DETAYLARI</Text>
            <View style={styles.tableHeader}>
              <Text style={{ ...styles.tableColHeader, width: '50%' }}>YÖNTEM</Text>
              <Text style={{ ...styles.tableColHeader, width: '50%', textAlign: 'right' }}>TUTAR</Text>
            </View>
            {paymentItems.map((item, i) => (
              <View style={styles.tableRow} key={i} wrap={false}>
                <Text style={{ ...styles.tableCol, width: '50%' }}>
                  {paymentMethodLabels[item.payment_method]} {item.bank ? `(${item.bank.name})` : ''}
                </Text>
                <Text style={{ ...styles.tableCol, width: '50%', textAlign: 'right' }}>₺{formatLira(item.amount)}</Text>
              </View>
            ))}

            {/* Summary */}
            <View style={styles.summaryContainer}>
                <View style={styles.summary}>
                    <View style={styles.summaryRow}>
                        <Text>Ara Toplam:</Text>
                        <Text>₺{formatLira(subTotal)}</Text>
                    </View>
                    {totalDiscount > 0 && (
                        <View style={styles.summaryRow}>
                            <Text style={styles.discountTotal}>Toplam İndirim:</Text>
                            <Text style={styles.discountTotal}>-₺{formatLira(totalDiscount)}</Text>
                        </View>
                    )}
                    <View style={{ ...styles.summaryRow, ...styles.totalRow }}>
                        <Text>Genel Toplam:</Text>
                        <Text>₺{formatLira(order.total_amount)}</Text>
                    </View>
                    
                    {(order.remaining_amount || 0) > 0 && (
                        <>
                            <View style={styles.summaryRow}>
                                <Text style={styles.paidTotal}>Toplam Ödenen:</Text>
                                <Text style={styles.paidTotal}>₺{formatLira(totalPaid)}</Text>
                            </View>
                            <View style={{ ...styles.summaryRow, ...styles.totalRow }}>
                                <Text style={styles.remainingDebtRow}>Kalan Borç:</Text>
                                <Text style={styles.remainingDebtRow}>₺{formatLira(order.remaining_amount)}</Text>
                            </View>
                        </>
                    )}
                </View>
            </View>
          </View>

          {/* Footer */}
          <View style={styles.footer} fixed>
            <View style={styles.signatures}>
              <View style={styles.signatureBox}>
                <Text>{customer.first_name} {customer.last_name}{"\n"}(Müşteri Adı / Soyadı / İmza)</Text>
              </View>
              <View style={styles.signatureBox}>
                <Text>GÜNNUR MOTOR OTOMOTİV{"\n"}(Yetkili Kaşe / İmza)</Text>
              </View>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
};
