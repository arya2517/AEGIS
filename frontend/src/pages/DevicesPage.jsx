import React, { useState, useEffect } from 'react';
import { getDevices, discoverDevices, pairDevice, unpairDevice, sendDeviceCommand } from '../api/devices.api';
import StatusBadge from '../components/common/StatusBadge';

export default function DevicesPage() {
  const [devices, setDevices] = useState([]);
  const [discovered, setDiscovered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [actionMessage, setActionMessage] = useState(null);

  const loadDevices = async () => {
    try {
      const data = await getDevices();
      setDevices(data || []);
    } catch (err) {
      console.error('Failed to load devices:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const data = await getDevices();
        if (isMounted) setDevices(data || []);
      } catch (err) {
        console.error('Failed to load devices:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    })();
    return () => { isMounted = false; };
  }, []);

  const handleScan = async () => {
    setScanning(true);
    setActionMessage(null);
    try {
      const results = await discoverDevices();
      setDiscovered(results || []);
      setActionMessage(`Scan complete: found ${results.length} discoverable devices.`);
    } catch (err) {
      setActionMessage('Failed to discover devices: ' + err.message);
    } finally {
      setScanning(false);
    }
  };

  const handlePair = async (dev) => {
    try {
      await pairDevice({
        name: dev.name,
        type: dev.type,
        manufacturer: dev.manufacturer,
        model: dev.model,
        network_identifier: dev.network_identifier
      });
      // Remove from discovered and reload paired
      setDiscovered(prev => prev.filter(d => d.id !== dev.id));
      await loadDevices();
      setActionMessage(`Paired ${dev.name} successfully.`);
    } catch (err) {
      setActionMessage('Pairing failed: ' + err.message);
    }
  };

  const handleUnpair = async (id, name) => {
    try {
      await unpairDevice(id);
      await loadDevices();
      setActionMessage(`Unpaired ${name}.`);
    } catch (err) {
      setActionMessage('Unpair failed: ' + err.message);
    }
  };

  const handleCommand = async (id, command) => {
    try {
      await sendDeviceCommand(id, command);
      await loadDevices();
    } catch (err) {
      setActionMessage(`Command error: ${err.message}`);
    }
  };

  return (
    <div className="page-container" style={{ padding: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <h2 style={{ margin: 0 }}>Device Management & IoT</h2>
          <p style={{ color: '#ccc', margin: '0.5rem 0 0 0' }}>
            AEGIS manages authorized smart devices on your local network with strict permission gating and auditable commands.
          </p>
        </div>
        <button
          onClick={handleScan}
          disabled={scanning}
          style={{
            backgroundColor: scanning ? '#383a48' : '#7c3cff',
            color: 'white',
            padding: '0.6rem 1.5rem',
            border: 'none',
            borderRadius: '4px',
            cursor: scanning ? 'not-allowed' : 'pointer',
            fontWeight: 'bold',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}
        >
          {scanning ? '📡 Scanning Network...' : '🔍 Scan for Devices'}
        </button>
      </div>

      {actionMessage && (
        <div style={{ backgroundColor: '#18241d', color: '#3cff9b', padding: '0.75rem 1.25rem', borderRadius: '4px', border: '1px solid #235836', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
          {actionMessage}
        </div>
      )}

      {/* Discovered Devices Banner */}
      {discovered.length > 0 && (
        <div className="card" style={{ backgroundColor: '#131824', border: '1px solid #24355a', padding: '1.5rem', borderRadius: '8px', marginBottom: '2rem' }}>
          <h3 style={{ marginTop: 0, color: '#3ca8ff' }}>Discovered Devices ({discovered.length})</h3>
          <p style={{ color: '#aaa', fontSize: '0.9rem' }}>The following devices are broadcasting on your local network. Explicitly pair to authorize access:</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
            {discovered.map(dev => (
              <div key={dev.id} style={{ backgroundColor: '#0b101c', padding: '1rem', borderRadius: '6px', border: '1px solid #1c2b48', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 'bold' }}>{dev.name}</div>
                  <div style={{ fontSize: '0.8rem', color: '#888' }}>{dev.type} • {dev.manufacturer}</div>
                  <div style={{ fontSize: '0.75rem', color: '#555' }}>IP: {dev.network_identifier}</div>
                </div>
                <button
                  onClick={() => handlePair(dev)}
                  style={{ backgroundColor: '#3ca8ff', color: 'white', border: 'none', padding: '0.4rem 0.9rem', borderRadius: '4px', cursor: 'pointer', fontSize: '0.85rem' }}
                >
                  Pair
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Paired Devices Grid */}
      <h3 style={{ marginBottom: '1rem' }}>Authorized Devices ({devices.length})</h3>

      {loading ? (
        <div style={{ padding: '2rem', textAlign: 'center', color: '#888' }}>Loading devices...</div>
      ) : devices.length === 0 ? (
        <div className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '3rem', borderRadius: '8px', textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>🔌</div>
          <h3>No devices paired yet</h3>
          <p style={{ color: '#888', maxWidth: '400px', margin: '0 auto 1.5rem auto' }}>
            Click "Scan for Devices" above to detect smart lights, plugs, displays, or audio nodes on your local network.
          </p>
          <button
            onClick={handleScan}
            disabled={scanning}
            style={{ backgroundColor: '#7c3cff', color: 'white', padding: '0.6rem 1.5rem', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
          >
            Start Scan
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem' }}>
          {devices.map(device => {
            const isOnline = device.status === 'connected';
            return (
              <div
                key={device.id}
                className="card"
                style={{
                  backgroundColor: '#13141a',
                  border: isOnline ? '1px solid #2e2f3d' : '1px solid #1e1f2a',
                  padding: '1.5rem',
                  borderRadius: '8px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between'
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                    <h4 style={{ margin: 0, fontSize: '1.1rem' }}>{device.name}</h4>
                    <StatusBadge
                      label={device.status}
                      variant={isOnline ? 'available' : 'coming-soon'}
                    />
                  </div>

                  <div style={{ fontSize: '0.85rem', color: '#aaa', marginBottom: '0.25rem' }}>
                    Type: <strong style={{ color: '#fff' }}>{device.type}</strong>
                  </div>
                  <div style={{ fontSize: '0.85rem', color: '#aaa', marginBottom: '0.25rem' }}>
                    Hardware: {device.manufacturer} ({device.model})
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#666', marginBottom: '1rem' }}>
                    Network ID: {device.network_identifier}
                  </div>
                </div>

                <div style={{ borderTop: '1px solid #1e1f2a', paddingTop: '1rem', marginTop: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      onClick={() => handleCommand(device.id, 'toggle')}
                      style={{
                        backgroundColor: isOnline ? '#2a1b3d' : '#1e1f2a',
                        color: isOnline ? '#b388ff' : '#888',
                        border: '1px solid #3d265a',
                        padding: '0.4rem 0.8rem',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '0.85rem',
                        fontWeight: 'bold'
                      }}
                    >
                      {isOnline ? '⚡ Power Off' : '⚡ Power On'}
                    </button>
                    <button
                      onClick={() => handleCommand(device.id, 'restart')}
                      style={{
                        backgroundColor: '#1e1f2a',
                        color: '#ccc',
                        border: 'none',
                        padding: '0.4rem 0.8rem',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '0.85rem'
                      }}
                    >
                      Restart
                    </button>
                  </div>

                  <button
                    onClick={() => handleUnpair(device.id, device.name)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#ff5c5c',
                      cursor: 'pointer',
                      fontSize: '0.8rem'
                    }}
                  >
                    Unpair
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <p style={{ fontSize: '0.85rem', color: '#666', marginTop: '2.5rem', textAlign: 'center' }}>
        AEGIS Device Security: All device commands verify local permission tokens and write immutable entries to the Audit Log.
      </p>
    </div>
  );
}
