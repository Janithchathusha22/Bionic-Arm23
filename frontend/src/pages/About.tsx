import React from 'react'

const About: React.FC = () => {
  return (
    <div className="about-page">
      {/* Dynamic Background Elements */}
      <div className="about-bg-shape shape-1"></div>
      <div className="about-bg-shape shape-2"></div>
      <div className="about-bg-shape shape-3"></div>

      <div className="container about-container">
        
        {/* Header Section */}
        <div className="about-header text-center">
          <div className="badge">Innovation & Purpose</div>
          <h1 className="about-title">About <span className="highlight-text">BionicArm</span></h1>
          <p className="about-subtitle">Pioneering the future of accessible prosthetics</p>
        </div>

        {/* Main Content Grid */}
        <div className="about-grid">
          
          {/* Left Column: Mission & Vision */}
          <div className="about-card glass-card span-2">
            <div className="card-icon">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
              </svg>
            </div>
            <h2>Our Mission</h2>
            <p className="about-text-lead">
              We are a research-based project focused on developing an <strong>affordable EMG-based bionic arm</strong> using modern technology such as sensors, microcontrollers, and 3D printing.
            </p>
            <p className="about-text">
              Our mission is to provide a practical and cost-effective solution for individuals with upper-limb amputations. This website supports that mission by offering an easy way for users to submit requests, communicate with the team, and track their orders.
            </p>
          </div>

          {/* Right Column: Image/Visual representation */}
          <div className="about-visual-card glass-card">
            <div className="visual-content">
              <div className="tech-rings">
                <div className="ring ring-1"></div>
                <div className="ring ring-2"></div>
                <div className="ring ring-3"></div>
                <div className="center-node">
                   <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect>
                    <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path>
                  </svg>
                </div>
              </div>
              <div className="visual-overlay-text">EMG Sensor Tech</div>
            </div>
          </div>

          {/* Bottom Full Width Area */}
          <div className="about-card glass-card span-3 highlight-card">
            <div className="card-icon glow-icon">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
              </svg>
            </div>
            <h2>Technology for Humanity</h2>
            <p className="about-text-large">
              We believe technology should improve lives, and this platform is one step toward making advanced prosthetic solutions more accessible to everyone.
            </p>
          </div>

        </div>
      </div>
    </div>
  )
}

export default About
