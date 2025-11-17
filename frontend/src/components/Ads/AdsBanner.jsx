import React from 'react';

// You will likely need to import some icons or other utilities here
// import { AdIcon } from 'lucide-react'; 

const AdsBanner = ({ adContent = "Space for an advertisement.", size = "small" }) => {

  // You can define different styles or structures based on the 'size' prop

  const bannerStyles = {
    padding: '15px',
    margin: '15px 0',
    backgroundColor: '#f9f9f9',
    border: '1px solid #ddd',
    borderRadius: '8px',
    textAlign: 'center',
    fontSize: size === 'large' ? '1.2em' : '0.9em',
    color: '#666',
  };

  return (
    <div style={bannerStyles}>
      {/* Example structure: */}
      {/* <AdIcon size={16} style={{ marginRight: '8px' }} /> */}
      <small style={{ display: 'block', textTransform: 'uppercase', marginBottom: '5px' }}>
        Advertisement
      </small>
      <p style={{ margin: 0, fontWeight: 'bold' }}>
        {adContent}
      </p>
      {size === 'large' && <p style={{ margin: '5px 0 0' }}>Click here to learn more.</p>}
    </div>
  );
};

export default AdsBanner;