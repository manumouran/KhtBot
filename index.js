require('dotenv').config();

const {
    Client,
    GatewayIntentBits,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    Events,
    AttachmentBuilder
} = require('discord.js');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers
    ]
});

const PENDING_CHANNEL = '1513371037486813296';

const ROLE_RANDOLA = '1426006297727467520';
const ROLE_NAO_REGISTRADO = '1513375650336211004';
const ROLE_OWNER = '1487249412945219716';

client.once('clientReady', () => {
    console.log(`Bot online como ${client.user.tag}`);
});

client.on('guildMemberAdd', async (member) => {
    try {
        await member.roles.add(ROLE_NAO_REGISTRADO);
        console.log(`Cargo adicionado para ${member.user.tag}`);
    } catch (err) {
        console.error(err);
    }
});

client.on(Events.InteractionCreate, async (interaction) => {

    // ======================
    // COMANDO SETUP
    // ======================
    if (interaction.isChatInputCommand()) {
        if (interaction.commandName === 'setupcheckin') {

            const embed = new EmbedBuilder()
                .setTitle('📋 Check-in KHT')
                .setDescription('Clique abaixo para fazer seu check-in.')
                .setColor('#5865F2');

            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId('abrir_checkin')
                    .setLabel('Fazer Check-in')
                    .setEmoji('📋')
                    .setStyle(ButtonStyle.Primary)
            );

            await interaction.channel.send({ embeds: [embed], components: [row] });

            return interaction.reply({
                content: '✅ Painel criado!',
                ephemeral: true
            });
        }
    }

    // ======================
    // BOTÃO CHECK-IN (FIX PRINCIPAL AQUI)
    // ======================
    if (interaction.isButton()) {

        if (interaction.customId === 'abrir_checkin') {

            const modal = new ModalBuilder()
                .setCustomId('modal_checkin')
                .setTitle('Check-in KHT');

            const nome = new TextInputBuilder()
                .setCustomId('nome')
                .setLabel('Nome')
                .setRequired(true)
                .setStyle(TextInputStyle.Short);

            const convidou = new TextInputBuilder()
                .setCustomId('convidou')
                .setLabel('Quem convidou você?')
                .setRequired(true)
                .setStyle(TextInputStyle.Short);

            const fluxo = new TextInputBuilder()
                .setCustomId('fluxo')
                .setLabel('Joga na Fluxo?')
                .setRequired(false)
                .setStyle(TextInputStyle.Short);

            const idFluxo = new TextInputBuilder()
                .setCustomId('idfluxo')
                .setLabel('ID da Fluxo')
                .setRequired(false)
                .setStyle(TextInputStyle.Short);

            modal.addComponents(
                new ActionRowBuilder().addComponents(nome),
                new ActionRowBuilder().addComponents(convidou),
                new ActionRowBuilder().addComponents(fluxo),
                new ActionRowBuilder().addComponents(idFluxo)
            );

            // 🔥 IMPORTANTE: sem await antes disso
            return interaction.showModal(modal);
        }

        // ======================
        // APROVAR
        // ======================
        if (interaction.customId.startsWith('aprovar_')) {

            if (!interaction.member.roles.cache.has(ROLE_OWNER)) {
                return interaction.reply({ content: '❌ Apenas Owners.', ephemeral: true });
            }

            const userId = interaction.customId.replace('aprovar_', '');
            const member = await interaction.guild.members.fetch(userId).catch(() => null);

            if (!member) {
                return interaction.reply({ content: 'Usuário não encontrado.', ephemeral: true });
            }

            try { await member.roles.remove(ROLE_NAO_REGISTRADO); } catch {}
            try { await member.roles.add(ROLE_RANDOLA); } catch {}

            // nickname
            try {
                const embed = interaction.message.embeds[0];
                const nome = embed?.fields?.find(f => f.name === '👤 Nome')?.value;

                if (nome) await member.setNickname(nome);
            } catch (err) {
                console.log('Erro nickname:', err);
            }

            // DM
            try {
                const image = new AttachmentBuilder('./assets/familiakht.png');

                const dm = new EmbedBuilder()
                    .setColor('#57F287')
                    .setTitle('🎉 Aprovado!')
                    .setDescription('Bem-vindo(a) aos KHT 😎');

                await member.send({ embeds: [dm], files: [image] });

            } catch (err) {
                console.log('Erro DM:', err.message);
            }

            const data = new Date().toLocaleString('pt-BR', {
                timeZone: 'America/Sao_Paulo'
            });

            return interaction.update({
                content: `✅ APROVADO\n👮 ${interaction.user}\n📅 ${data}`,
                embeds: [],
                components: []
            });
        }

        // ======================
        // RECUSAR
        // ======================
        if (interaction.customId.startsWith('recusar_')) {

            if (!interaction.member.roles.cache.has(ROLE_OWNER)) {
                return interaction.reply({ content: '❌ Apenas Owners.', ephemeral: true });
            }

            const userId = interaction.customId.replace('recusar_', '');
            const member = await interaction.guild.members.fetch(userId).catch(() => null);

            if (!member) {
                return interaction.reply({ content: 'Usuário não encontrado.', ephemeral: true });
            }

            try {
                await member.send('❌ Seu acesso foi recusado.');
            } catch {}

            try {
                await member.kick('Check-in recusado');
            } catch {}

            const data = new Date().toLocaleString('pt-BR', {
                timeZone: 'America/Sao_Paulo'
            });

            return interaction.update({
                content: `❌ RECUSADO\n👮 ${interaction.user}\n📅 ${data}`,
                embeds: [],
                components: []
            });
        }
    }

    // ======================
    // MODAL
    // ======================
    if (interaction.isModalSubmit()) {

        if (interaction.customId === 'modal_checkin') {

            const nome = interaction.fields.getTextInputValue('nome');
            const convidou = interaction.fields.getTextInputValue('convidou');
            const fluxo = interaction.fields.getTextInputValue('fluxo') || 'Não informado';
            const idFluxo = interaction.fields.getTextInputValue('idfluxo') || 'Não informado';

            const canal = await client.channels.fetch(PENDING_CHANNEL).catch(() => null);

            if (!canal) {
                return interaction.reply({
                    content: '❌ Canal não encontrado.',
                    ephemeral: true
                });
            }

            const embed = new EmbedBuilder()
                .setTitle('📋 Novo Check-in')
                .setColor('#57F287')
                .addFields(
                    { name: '👤 Nome', value: nome },
                    { name: '🤝 Convidado por', value: convidou },
                    { name: '🎮 Fluxo', value: fluxo },
                    { name: '🆔 ID Fluxo', value: idFluxo },
                    { name: '👤 Discord', value: `<@${interaction.user.id}>` }
                );

            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId(`aprovar_${interaction.user.id}`)
                    .setLabel('Aprovar')
                    .setStyle(ButtonStyle.Success),

                new ButtonBuilder()
                    .setCustomId(`recusar_${interaction.user.id}`)
                    .setLabel('Recusar')
                    .setStyle(ButtonStyle.Danger)
            );

            await canal.send({ embeds: [embed], components: [row] });

            if (!interaction.replied && !interaction.deferred) {
                return interaction.reply({
                    content: '✅ Enviado para análise!',
                    ephemeral: true
                });
            }
        }
    }
});

client.login(process.env.TOKEN);