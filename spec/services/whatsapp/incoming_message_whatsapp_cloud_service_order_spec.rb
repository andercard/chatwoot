require 'rails_helper'

describe Whatsapp::IncomingMessageWhatsappCloudService do
  describe '#perform with catalog orders and regular messages' do
    after do
      Redis::Alfred.scan_each(match: 'MESSAGE_SOURCE_KEY::*') { |key| Redis::Alfred.delete(key) }
    end

    let!(:whatsapp_channel) { create(:channel_whatsapp, provider: 'whatsapp_cloud', sync_templates: false, validate_provider_config: false) }
    let(:sender_number) { '2423423243' }
    let(:wamid) { 'wamid.HBgLNTczMDAwMDAwMDAVAgASGBQzQTRC' }
    let(:message) { { from: sender_number, id: wamid, timestamp: '1664799904' } }
    let(:params) do
      {
        phone_number: whatsapp_channel.phone_number,
        object: 'whatsapp_business_account',
        entry: [{
          changes: [{
            value: {
              contacts: [{ profile: { name: 'Sojan Jose' }, wa_id: sender_number }],
              messages: [message]
            }
          }]
        }]
      }.with_indifferent_access
    end
    let(:order_item) { { product_retailer_id: 'SKU-TAZA-001', quantity: 1, item_price: 230_000, currency: 'COP' } }
    let(:second_order_item) { { product_retailer_id: 'SKU-CUADRO-014', quantity: 2, item_price: 90_000, currency: 'COP' } }

    def perform
      described_class.new(inbox: whatsapp_channel.inbox, params: params).perform
      whatsapp_channel.inbox.messages.last
    end

    context 'when the message is an order with one product and no note' do
      let(:message) do
        { from: sender_number, id: wamid, timestamp: '1664799904', type: 'order',
          order: { catalog_id: '123', text: '', product_items: [order_item] } }
      end

      it 'stores a readable content without the note line' do
        expect(perform.content).to eq("🛒 Pedido del catálogo (1 producto)\n• 1 × SKU-TAZA-001 — COP 230.000")
      end

      it 'keeps the wamid as source_id and creates no attachments' do
        created = perform
        expect(created.source_id).to eq(wamid)
        expect(created.attachments).to be_empty
        expect(created).to be_incoming
      end

      it 'stores the order as received in content_attributes' do
        expect(perform.content_attributes['order']).to eq(
          'catalog_id' => '123', 'text' => '',
          'product_items' => [order_item.stringify_keys]
        )
      end

      it 'does not try to download media' do
        expect_any_instance_of(described_class).not_to receive(:download_attachment_file) # rubocop:disable RSpec/AnyInstance
        perform
      end
    end

    context 'when the message is an order with two products and a note' do
      let(:message) do
        { from: sender_number, id: wamid, timestamp: '1664799904', type: 'order',
          order: { catalog_id: '123', text: 'Para regalo', product_items: [order_item, second_order_item] } }
      end

      it 'lists every product and the note' do
        expect(perform.content).to eq(
          "🛒 Pedido del catálogo (2 productos)\n• 1 × SKU-TAZA-001 — COP 230.000\n• 2 × SKU-CUADRO-014 — COP 90.000\nNota: Para regalo"
        )
      end

      it 'includes content_attributes.order in the message webhook payload' do
        webhook_data = perform.webhook_data
        expect(webhook_data[:content_attributes]['order']['product_items'].size).to eq(2)
        expect(webhook_data[:source_id]).to eq(wamid)
      end
    end

    context 'when the message is not an order' do
      context 'with text' do
        let(:message) { { from: sender_number, id: wamid, timestamp: '1664799904', type: 'text', text: { body: 'Hola' } } }

        it 'keeps content and has no order attribute' do
          created = perform
          expect(created.content).to eq('Hola')
          expect(created.content_attributes).not_to have_key('order')
        end
      end

      context 'with a button reply' do
        let(:message) { { from: sender_number, id: wamid, timestamp: '1664799904', type: 'button', button: { text: 'Sí' } } }

        it('keeps the button text') { expect(perform.content).to eq('Sí') }
      end

      context 'with an interactive reply' do
        let(:message) do
          { from: sender_number, id: wamid, timestamp: '1664799904', type: 'interactive',
            interactive: { type: 'list_reply', list_reply: { id: '1', title: 'Opción 1' } } }
        end

        it('keeps the reply title') { expect(perform.content).to eq('Opción 1') }
      end

      context 'with a location' do
        let(:message) do
          { from: sender_number, id: wamid, timestamp: '1664799904', type: 'location',
            location: { latitude: 4.6, longitude: -74.1, name: 'Casa', address: 'Calle 1' } }
        end

        it 'creates the location attachment' do
          expect(perform.attachments.first.file_type).to eq('location')
        end
      end

      context 'with contacts' do
        let(:message) do
          { from: sender_number, id: wamid, timestamp: '1664799904', type: 'contacts',
            contacts: [{ name: { formatted_name: 'Maria Perez' }, phones: [{ phone: '+57300111222', wa_id: '57300111222' }] }] }
        end

        it 'creates the contact attachment' do
          expect(perform.attachments.first.file_type).to eq('contact')
        end
      end

      context 'with a reaction' do
        let(:message) { { from: sender_number, id: wamid, timestamp: '1664799904', type: 'reaction', reaction: { emoji: '👍' } } }

        it('is still skipped') { expect(perform).to be_nil }
      end
    end
  end
end
