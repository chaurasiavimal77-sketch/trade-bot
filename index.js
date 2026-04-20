const {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  Events,
  SlashCommandBuilder,
  ButtonBuilder,
  ButtonStyle,
  ActionRowBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  EmbedBuilder
} = require('discord.js');

const fs = require('fs');
const path = require('path'); // 👈 ADD THIS

const filePath = path.join(__dirname, 'trades.json'); // 👈 ADD THIS

// 🔥 REPLACE old loadTrades with THIS
function loadTrades() {
  try {
    const data = fs.readFileSync(filePath, 'utf8');
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

function saveTrades(data) {
    console.log("Saving to:", filePath); // 👈 MUST BE HERE
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

// 🔑 YOUR INFO
const TOKEN = process.env.TOKEN; // ✅ changed
const CLIENT_ID = "1495453337154486362";
const GUILD_ID = "1410560803106586626";
const CHANNEL_ID = "1489983802314068118";

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

// ✅ READY
client.once('clientReady', async () => {
  console.log(`✅ Logged in as ${client.user.tag}`);
  console.log("🚀 Registering commands...");

 const commands = [
  new SlashCommandBuilder()
    .setName('trade')
    .setDescription('Create a trade'),

  new SlashCommandBuilder()
  .setName('mytrades')
  .setDescription('View trades')
  .addUserOption(option =>
    option.setName('user')
      .setDescription('User to check (staff only)')
      .setRequired(false)
  )
];

  const rest = new REST({ version: '10' }).setToken(TOKEN);

  await rest.put(
    Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
    { body: commands }
  );

  console.log("✅ Slash command registered");
});

// 🎯 INTERACTIONS (ALL IN ONE PLACE)
client.on(Events.InteractionCreate, async interaction => {

  // 🔒 Restrict to channel
  if (interaction.channelId !== CHANNEL_ID) return;

  // =========================
  // 1️⃣ SLASH COMMAND
  // =========================
  if (interaction.isChatInputCommand()) {

  // 🛒 TRADE COMMAND
  if (interaction.commandName === 'trade') {

     const button = new ButtonBuilder()
        .setCustomId('start_trade')
        .setLabel('➕ Create Trade')
        .setStyle(ButtonStyle.Primary);

      const row = new ActionRowBuilder().addComponents(button);

      await interaction.reply({
        content: "Click the button to create your trade:",
        components: [row]
      });
    }

    // 📦 MYTRADES COMMAND
    else if (interaction.commandName === 'mytrades') {

      const STAFF_ROLES = [
    "1442046079334875187",//Founder    
    "1442045937328328766",//Owner    
    "1472238376185888929",//Co owner
    "1434253010451824691",// Community manager 
    "1455418805357383711",// Server manager   
    "1411017594223329311", // Administrator
    "1411618205096738876", // Senior moderator
    "1411017407530537081", // Moderator
    "1411017864529317938", // Trial moderator
    "1490257007842693240", // Lead helper
    "1452279479220047892", // Ticket Manager
    "1450511024297087219", // Ticket support
     "1420319881584312340", // Lead Officer
     "1422988978508009583"  // Helper    
      ];

      const targetUser = interaction.options.getUser('user') || interaction.user;

      const member = interaction.member;

      const isStaff = member.roles.cache.some(role =>
        STAFF_ROLES.includes(role.id)
      );

      if (targetUser.id !== interaction.user.id && !isStaff) {
        return interaction.reply({
          content: "❌ You can't view others' trades",
          ephemeral: true
        });
      }

      const trades = loadTrades();

      const userTrades = trades.filter(t => t.creator === targetUser.id);

      if (userTrades.length === 0) {
        return interaction.reply({
          content: `❌ No trades found for ${targetUser}`,
          ephemeral: true
        });
      }

      const list = userTrades.map(t =>
        `#${t.id} | ${t.offer} → ${t.want} | ${t.status}`
      ).join("\n");

      await interaction.reply({
        content: `📦 Trades for ${targetUser}:\n${list}`,
        ephemeral: true
      });
    }
  }

  // 👇 keep your button + modal code BELOW this


  // =========================
  // 2️⃣ BUTTON CLICK
  // =========================
  else if (interaction.isButton()) {

    // 👉 open modal
    if (interaction.customId === 'start_trade') {

      const modal = new ModalBuilder()
        .setCustomId('trade_modal')
        .setTitle('Create Trade');

      const offerInput = new TextInputBuilder()
        .setCustomId('offer')
        .setLabel('What are you offering?')
        .setStyle(TextInputStyle.Paragraph);

      const wantInput = new TextInputBuilder()
        .setCustomId('want')
        .setLabel('What do you want in return?')
        .setStyle(TextInputStyle.Paragraph);

      const row1 = new ActionRowBuilder().addComponents(offerInput);
      const row2 = new ActionRowBuilder().addComponents(wantInput);

      modal.addComponents(row1, row2);

      await interaction.showModal(modal);
    }

    // 👉 ACCEPT
    else if (interaction.customId === 'accept_trade') {

     const footer = interaction.message.embeds[0].footer?.text;
const creatorId = footer?.split("CreatorID:")[1];

// ❌ prevent self-accept
if (creatorId === interaction.user.id) {
  return interaction.reply({
    content: "❌ You can't accept your own trade!",
    ephemeral: true
  });
}

// 🔒 disable buttons
const disabledRow = new ActionRowBuilder().addComponents(
  new ButtonBuilder()
    .setCustomId('accepted')
    .setLabel('✅ Accepted')
    .setStyle(ButtonStyle.Success)
    .setDisabled(true),

  new ButtonBuilder()
    .setCustomId('declined')
    .setLabel('❌ Declined')
    .setStyle(ButtonStyle.Danger)
    .setDisabled(true)
);

// 🟢 update embed
const embed = EmbedBuilder.from(interaction.message.embeds[0])
  .setFooter({ text: `Accepted by ${interaction.user.tag}` })
  .setColor("Green");

await interaction.update({
  embeds: [embed],
  components: [disabledRow]
});
    }

    // 👉 DECLINE
    else if (interaction.customId === 'decline_trade') {

      await interaction.reply({
        content: `❌ ${interaction.user} declined this trade.`,
        ephemeral: true
      });
    }
  }

  // =========================
  // 3️⃣ MODAL SUBMIT
  // =========================
  else if (interaction.isModalSubmit()) {
 if (interaction.customId === 'trade_modal') {

      await interaction.deferReply(); // 🔥 prevents timeout

      const offer = interaction.fields.getTextInputValue('offer');
      const want = interaction.fields.getTextInputValue('want');

      let trades = loadTrades();
      const tradeId = trades.length + 1;
      
      trades.push({
  
        id: tradeId,
        creator: interaction.user.id,
        offer: offer,
        want: want,
        status: "open"
});

saveTrades(trades);

// 👇 ADD THIS LINE HERE
console.log("Saving trade:", tradeId, offer, want);

 // create buttons     
const buttons = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('accept_trade')
          .setLabel('✅ Accept')
          .setStyle(ButtonStyle.Success),

        new ButtonBuilder()
          .setCustomId('decline_trade')
          .setLabel('❌ Decline')
          .setStyle(ButtonStyle.Danger)
      );

      const embed = new EmbedBuilder()
  .setTitle(`📢 Trade #${tradeId}`) // 🔥 NEW
  .setDescription(`${interaction.user}`)
  .addFields(
    { name: "🛒 Trading", value: offer },
    { name: "🔁 For", value: want }
  )
  .setFooter({ text: `CreatorID:${interaction.user.id}|TradeID:${tradeId}` }) // 🔥 IMPORTANT
  .setColor("Blue");

      await interaction.editReply({
        embeds: [embed],
        components: [buttons]
      });
    }
  }
});

// ▶️ START
client.login(TOKEN);