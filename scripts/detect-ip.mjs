import os from 'node:os';

export function getLanIp() {
  const nets = os.networkInterfaces();
  // 1. First priority: Wi-Fi or Wireless interfaces
  for (const [name, addrs] of Object.entries(nets)) {
    if (!addrs || name.toLowerCase().includes('vethernet') || name.toLowerCase().includes('wsl')) continue;
    if (name.toLowerCase().includes('wi-fi') || name.toLowerCase().includes('wireless') || name.toLowerCase().includes('wlan')) {
      for (const addr of addrs) {
        if (addr.family === 'IPv4' && !addr.internal && !addr.address.startsWith('169.254')) {
          return addr.address;
        }
      }
    }
  }

  // 2. Second priority: Any physical non-virtual Ethernet interface
  for (const [name, addrs] of Object.entries(nets)) {
    if (!addrs || name.toLowerCase().includes('vethernet') || name.toLowerCase().includes('wsl')) continue;
    for (const addr of addrs) {
      if (addr.family === 'IPv4' && !addr.internal && !addr.address.startsWith('169.254')) {
        return addr.address;
      }
    }
  }

  return '127.0.0.1';
}

if (process.argv[1]?.endsWith('detect-ip.mjs')) {
  process.stdout.write(getLanIp());
}

